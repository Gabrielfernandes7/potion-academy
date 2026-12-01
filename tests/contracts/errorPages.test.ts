// Contract of the error pages and the links to the story: checks that the pages exist, have the basics
// (language, title, a link back to the game) and that Vite publishes them. Reads the source code, without starting the server.
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import notFound from '../../404.html?raw';
import serverError from '../../500.html?raw';
import bookHtml from '../../book.html?raw';
import indexHtml from '../../index.html?raw';
import historyHtml from '../../history.html?raw';
import viteConfig from '../../vite.config.ts?raw';

describe('error pages', () => {
  for (const [name, html, code] of [['404', notFound, '404'], ['500', serverError, '500']] as const) {
    it(`${name}.html has a language, title, code ${code} and a link back to the game`, () => {
      expect(html).toContain('<html lang="pt-BR">');
      expect(html).toMatch(/<title>[^<]+<\/title>/);
      expect(html).toMatch(new RegExp(`class="code[^"]*">${code}</p>`));
      expect(html).toContain('href="/"');
      expect(html).toContain('name="robots" content="noindex"');
    });
  }

  it('Vite publishes both pages', () => {
    expect(viteConfig).toContain("notFound: '404.html'");
    expect(viteConfig).toContain("serverError: '500.html'");
  });
});

describe('the book and the story log', () => {
  it('the menu leads to the Book of Roo, and the prose book keeps the log (which the animated book also points to)', () => {
    expect(indexHtml).toContain('href="/book.html"');
    expect(historyHtml).toContain('id="log"');
    expect(historyHtml).toContain('href="/book.html"'); // the prose points to the animated book
    expect(bookHtml).toContain('href="/history.html#log"');
  });
});

describe('every HTML page has the same head', () => {
  const pages = readdirSync(resolve(__dirname, '../..')).filter(f => f.endsWith('.html'));

  it('finds all the pages', () => {
    expect(pages.sort()).toEqual(['404.html', '500.html', 'book.html', 'history.html', 'index.html', 'manuscript.html', 'sprites.html']);
  });

  for (const page of pages) {
    it(`${page}: language, charset, viewport, theme color, title, description and icon`, () => {
      const html = readFileSync(resolve(__dirname, '../..', page), 'utf8');
      expect(html.startsWith('<!DOCTYPE html>\n<html lang="pt-BR">')).toBe(true);
      expect(html).toContain('<meta charset="UTF-8">');
      expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');
      expect(html).toMatch(/<meta name="theme-color" content="#[0-9a-f]{6}">/);
      expect(html).toMatch(/<title>Potion Academy(: [^<]+)?<\/title>/);
      expect(html).toMatch(/<meta name="description" content="[^"]+">/);
      expect(html).toMatch(/<link rel="icon" [^>]*favicon\.svg/);
    });
  }
});
