import http from 'node:http';
import { HttpError, sendJson } from './http.js';
import {
  listBooks,
  getBook,
  createBook,
  replaceBook,
  updateBook,
  deleteBook,
} from './books-controller.js';

const port = process.env.PORT ?? 3000;

const server = http.createServer(async (req, res) => {
  const { method } = req;
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');

  try {
    if (method === 'GET' && pathname === '/books') {
      req.query = Object.fromEntries(searchParams);
      await listBooks(req, res);
      return;
    }

    if (method === 'POST' && pathname === '/books') {
      await createBook(req, res);
      return;
    }

    const parts = pathname.split('/');
    const isBookPath = parts.length === 3 && parts[1] === 'books';

    if (method === 'GET' && isBookPath) {
      req.params = { id: parts[2] };
      await getBook(req, res);
      return;
    }

    if (method === 'PUT' && isBookPath) {
      req.params = { id: parts[2] };
      await replaceBook(req, res);
      return;
    }

    if (method === 'PATCH' && isBookPath) {
      req.params = { id: parts[2] }
      await updateBook(req, res);
      return;
    }

    if (method === 'DELETE' && isBookPath) {
      req.params = { id: parts[2] };
      await deleteBook(req, res);
      return;
    }

    sendJson(res, 404, { error: 'Route not found' });
  } catch (err) {
    // erreur prevue -> on renvoie son code
    if (err instanceof HttpError) {
      sendJson(res, err.status, { error: err.message });
      return;
    }

    console.error(err);
    sendJson(res, 500, { error: 'Server error' });
  }
});

server.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
