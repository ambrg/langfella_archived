import { readingTime } from './reading-time';

describe('readingTime', () => {
  it('should show minutes and hours', () => {
    expect(readingTime(10)).toBe('1 min');
    expect(readingTime(150 * 59)).toBe('59 min');
    expect(readingTime(150 * 60)).toBe('1 h');
    expect(readingTime(150 * 80)).toBe('1 h 20 min');
  });
});
