import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const file = path.join(import.meta.dirname, 'books.json');

export async function loadBooks() {
  const content = await readFile(file, 'utf8');
  return JSON.parse(content);
}

export async function saveBooks(books) {
  await writeFile(file, JSON.stringify(books, null, 2) + '\n');
}

if (import.meta.main) {
    const books=await loadbooks ();
    console.log(books);
}   

else {
    console.log ("Le module a été importé dans un autre fichier") 

}

