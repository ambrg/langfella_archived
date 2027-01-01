// Builds what is missing or out of date, starts the backend and the frontend, and opens the app.
// Usage: npm start (or: node start.mjs), with --no-open to leave the browser alone. Ctrl+C stops everything.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readdirSync, statSync } from 'node:fs';
import { connect } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const BACKEND = join(ROOT, 'backend');
const JAR = join(BACKEND, 'target', 'langfella-0.0.1-SNAPSHOT.jar');
const SERVER = join(ROOT, 'dist', 'langfella', 'server', 'server.mjs');
const LOG = join(BACKEND, 'data', 'langfella.log');
const WINDOWS = process.platform === 'win32';
// The frontend expects the backend on port 8000
const API_PORT = Number(process.env.SERVER_PORT ?? 8000);
const APP_PORT = Number(process.env.PORT ?? 4000);
const APP_URL = `http://localhost:${APP_PORT}`;
const START_TIMEOUT_MS = 90_000;

const children = [];

function stop(code) {
  children.forEach((child) => child.kill());
  process.exit(code);
}

function fail(message) {
  console.error(`\n${message}`);
  stop(1);
}

function run(title, command, args, options) {
  console.log(`\n${title}`);
  const { status } = spawnSync(command, args, { cwd: ROOT, stdio: 'inherit', ...options });
  if (status !== 0) {
    fail(`This step failed: ${title}`);
  }
}

/** The home folder of Java 21, from JAVA_HOME or the PATH. Other versions can't build the backend. */
function findJava() {
  const candidates = [process.env.JAVA_HOME && join(process.env.JAVA_HOME, 'bin', 'java'), 'java'].filter(Boolean);
  for (const java of candidates) {
    const { stderr } = spawnSync(java, ['-XshowSettings:properties', '-version'], { encoding: 'utf8' });
    const setting = (name) => stderr?.match(new RegExp(`^\\s*${name} = (.+?)\\s*$`, 'm'))?.[1];
    if (setting('java\\.specification\\.version') === '21') {
      return setting('java\\.home');
    }
  }
  return fail(`Langfella needs a Java 21 JDK. Install it, open a new terminal and try again:
  Windows  winget install Microsoft.OpenJDK.21
  macOS    brew install --cask microsoft-openjdk@21
  Linux    the package openjdk-21-jdk (or similar)
If you have several versions, let JAVA_HOME point to version 21.`);
}

/** When something in these files or folders changed last. Folders count too, because deleting a file changes them. */
function lastChange(...paths) {
  return Math.max(...paths.map((path) => {
    const stats = statSync(path);
    return stats.isDirectory()
      ? Math.max(stats.mtimeMs, ...readdirSync(path).map((name) => lastChange(join(path, name))))
      : stats.mtimeMs;
  }));
}

function isOutdated(result, ...sources) {
  return !existsSync(result) || statSync(result).mtimeMs < lastChange(...sources);
}

function isListening(port) {
  return new Promise((resolve) => {
    const socket = connect({ port, host: 'localhost' });
    socket.once('error', () => resolve(false));
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
  });
}

function start(name, command, args, options) {
  const child = spawn(command, args, options);
  children.push(child);
  child.once('error', (error) => fail(`The ${name} could not be started: ${error.message}`));
  child.once('exit', () => fail(`The ${name} has stopped. See ${LOG}`));
}

async function waitFor(name, port) {
  const end = Date.now() + START_TIMEOUT_MS;
  while (!(await isListening(port))) {
    if (Date.now() > end) {
      fail(`The ${name} did not start in time. See ${LOG}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}

if (Number(process.versions.node.split('.')[0]) < 20) {
  fail(`Langfella needs Node.js 20 or later, and this is ${process.version}. Get it from https://nodejs.org`);
}
const javaHome = findJava();
for (const port of [API_PORT, APP_PORT]) {
  if (await isListening(port)) {
    fail(`Port ${port} is in use. Is Langfella running already? Then open ${APP_URL} or stop it first.`);
  }
}

if (isOutdated(join(ROOT, 'node_modules', '.package-lock.json'), join(ROOT, 'package-lock.json'))) {
  // npm is a script on Windows, which needs a shell
  run('Installing packages. This takes a few minutes the first time.', 'npm ci --no-audit --no-fund', [], { shell: true });
}
if (isOutdated(SERVER, ...['src', 'server.ts', 'angular.json', 'package-lock.json', 'tsconfig.json', 'tsconfig.app.json']
  .map((name) => join(ROOT, name)))) {
  run('Building the frontend', process.execPath, [join('node_modules', '@angular', 'cli', 'bin', 'ng.js'), 'build']);
}
if (isOutdated(JAR, join(BACKEND, 'src', 'main'), join(BACKEND, 'pom.xml'))) {
  const args = ['-B', '-ntp', '-q', 'package', '-DskipTests'];
  run('Building the backend', WINDOWS ? 'cmd.exe' : 'sh', WINDOWS ? ['/c', '.\\mvnw.cmd', ...args] : ['mvnw', ...args],
    { cwd: BACKEND, env: { ...process.env, JAVA_HOME: javaHome } });
}

process.once('SIGINT', () => stop(0));
process.once('SIGTERM', () => stop(0));

console.log('\nStarting Langfella');
mkdirSync(dirname(LOG), { recursive: true });
const log = openSync(LOG, 'w');
// Only this computer can reach the servers
start('backend', join(javaHome, 'bin', 'java'), ['-jar', JAR],
  { cwd: BACKEND, stdio: ['ignore', log, log], env: { ...process.env, SERVER_PORT: API_PORT, SERVER_ADDRESS: '127.0.0.1' } });
start('frontend', process.execPath, [SERVER],
  { cwd: ROOT, stdio: ['ignore', log, log], env: { ...process.env, PORT: APP_PORT, HOST: 'localhost' } });
await waitFor('backend', API_PORT);
await waitFor('frontend', APP_PORT);

console.log(`\nLangfella is ready at ${APP_URL}\nPress Ctrl+C to stop it.`);
if (!process.argv.includes('--no-open')) {
  const [command, ...args] = WINDOWS ? ['cmd.exe', '/c', 'start', APP_URL] : [process.platform === 'darwin' ? 'open' : 'xdg-open', APP_URL];
  spawn(command, args, { stdio: 'ignore' }).once('error', () => {});
}
