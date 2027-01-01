import { Author } from './models/articles';

export function authorNames(authors: Author[] | undefined): string {
  return (authors ?? [])
    .map((author) => [author.firstName, author.lastName].filter(Boolean).join(' '))
    .join(', ');
}
