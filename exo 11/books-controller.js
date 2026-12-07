import { loadBooks, saveBooks } from './books.js';
import { HttpError, readJson, sendJson } from './http.js';

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function checkBook(book) {
  if (!isNonEmptyString(book.title) || !isNonEmptyString(book.author)) {
    throw new HttpError(400, 'title and author are required');
  }
}

function findBookIndex(books, id) {
  const index = books.findIndex((b) => b.id === id);
  if (index === -1) {
    throw new HttpError(404, 'Book not found');
  }
  return index;
}

export async function getBook(req, res) {
  const books = await loadBooks();
  const index = findBookIndex(books, Number(req.params.id));
  sendJson(res, 200, books[index]);
}

export async function replaceBook(req, res) {
  const data = await readJson(req);
  checkBook(data ?? {});

  const id = Number(req.params.id);
  const books = await loadBooks();
  const index = findBookIndex(books, id);
  const book = { id, title: data.title, author: data.author, year: data.year };

  books[index] = book;
  await saveBooks(books);

  sendJson(res, 200, book);
}

export async function updateBook(req, res) {
  const data = await readJson(req);

  const id = Number(req.params.id);
  const books = await loadBooks();
  const index = findBookIndex(books, id);
  const current = books[index];
  const book = {
    id,
    title: data?.title ?? current.title,
    author: data?.author ?? current.author,
    year: data?.year ?? current.year,
  };
  checkBook(book);

  books[index] = book;
  await saveBooks(books);

  sendJson(res, 200, book);
}

export async function deleteBook(req, res) {
  const books = await loadBooks();
  const index = findBookIndex(books, Number(req.params.id));

  books.splice(index, 1);
  await saveBooks(books);

  res.statusCode = 204;
  res.end();
}

export async function listBooks(req, res) {
  const { q, author, from } = req.query;

  if (from && Number.isNaN(Number(from))) {
    throw new HttpError(400, 'from must be a number');
  }

  let books = await loadBooks();

  if (q) {
    books = books.filter((b) => b.title.toLowerCase().includes(q.toLowerCase()));
  }
  if (author) {
    books = books.filter((b) => b.author.toLowerCase().includes(author.toLowerCase()));
  }
  if (from) {
    books = books.filter((b) => b.year >= Number(from));
  }

  sendJson(res, 200, books);
}

export async function createBook(req, res) {
  const data = await readJson(req);
  checkBook(data ?? {});

  const books = await loadBooks();
  const id = books.length === 0 ? 1 : Math.max(...books.map((b) => b.id)) + 1;
  const book = { id, title: data.title, author: data.author, year: data.year };

  books.push(book);
  await saveBooks(books);

  res.setHeader('Location', `/books/${id}`);
  sendJson(res, 201, book);
}
