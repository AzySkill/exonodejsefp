import http from 'node:http';
import { loadBooks, saveBooks } from './books.js';

const port = process.env.PORT ?? 3000;

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

async function readJson(req) {
  const body = await readBody(req);
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function isValidBook(book) {
  return isNonEmptyString(book?.title) && isNonEmptyString(book?.author);
}

const server = http.createServer(async (req, res) => {
  const { method } = req;
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');

  try {
    if (method === 'GET' && pathname === '/books') {
      const q = searchParams.get('q');
      const author = searchParams.get('author');
      const from = searchParams.get("from");

      if (from && Number.isNaN(Number(from))) {
        sendJson(res, 400, { error: 'from must be a number' });
        return;
      }

      let books = await loadBooks();

      // filtre sur le titre (insensible a la case)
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
      return;
    }

    if (method === 'POST' && pathname === '/books') {
      const data = await readJson(req);
      if (data === undefined) {
        sendJson(res, 400, { error: 'Invalid JSON' });
        return;
      }
      if (!isValidBook(data)) {
        sendJson(res, 400, { error: 'title and author are required' });
        return;
      }

      const books = await loadBooks();
      const id = books.length === 0 ? 1 : Math.max(...books.map((b) => b.id)) + 1;
      const book = { id, title: data.title, author: data.author, year: data.year };

      books.push(book);
      await saveBooks(books);

      res.setHeader('Location', `/books/${id}`);
      sendJson(res, 201, book);
      return;
    }

    const parts = pathname.split('/');
    const isBookPath = parts.length === 3 && parts[1] === 'books';
    const id = Number(parts[2]);

    if (method === 'GET' && isBookPath) {
      const books = await loadBooks();
      const book = books.find((b) => b.id === id);

      if (!book) {
        sendJson(res, 404, { error: 'Book not found' });
        return;
      }

      sendJson(res, 200, book);
      return;
    }

    if (method === 'PUT' && isBookPath) {
      const data = await readJson(req);
      if (data === undefined) {
        sendJson(res, 400, { error: 'Invalid JSON' });
        return;
      }
      if (!isValidBook(data)) {
        sendJson(res, 400, { error: 'title and author are required' });
        return;
      }

      const books = await loadBooks();
      const index = books.findIndex((b) => b.id === id);
      if (index === -1) {
        sendJson(res, 404, { error: 'Book not found' });
        return;
      }

      const book = { id, title: data.title, author: data.author, year: data.year };
      books[index] = book;
      await saveBooks(books);

      sendJson(res, 200, book);
      return;
    }

    if (method === 'PATCH' && isBookPath) {
      const data = await readJson(req);
      if (data === undefined) {
        sendJson(res, 400, { error: 'Invalid JSON' });
        return;
      }

      const books = await loadBooks();
      const index = books.findIndex((b) => b.id === id);
      if (index === -1) {
        sendJson(res, 404, { error: 'Book not found' });
        return;
      }

      const current = books[index];
      const book = {
        id,
        title: data?.title ?? current.title,
        author: data?.author ?? current.author,
        year: data?.year ?? current.year,
      };
      if (!isValidBook(book)) {
        sendJson(res, 400, { error: 'title and author are required' });
        return;
      }

      books[index] = book;
      await saveBooks(books);

      sendJson(res, 200, book);
      return;
    }

    // supprime un livre
    if (method === 'DELETE' && isBookPath) {
      let books = await loadBooks();
      const index = books.findIndex((book) => book.id === id);
      if (index === -1) {
        sendJson(res, 404, { error: "Book not found" });
        return;
      }

      books.splice(index, 1)
      await saveBooks(books);

      res.statusCode = 204;
      res.end();
      return;
    }

    sendJson(res, 404, { error: 'Route not found' });
  } catch (err) {
    console.error(err);
    sendJson(res, 500, { error: 'Server error' });
  }
});

server.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
