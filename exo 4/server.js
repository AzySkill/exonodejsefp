import { loadBooks } from './books.js';
// ...
  if (method === 'GET' && pathname === '/books') {
    loadBooks((err, books) => {
      if (err) {
        console.error(err);
        sendJson(res, 500, { error: 'Server error' });
        return;
      }
      sendJson(res, 200, books);
    });
    return;
  }