'use strict';

const article = document.querySelector('#anleitung');

function appendInline(parent, text) {
  const pattern = /\*\*([^*]+)\*\*|(https:\/\/[^\s]+)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    parent.append(document.createTextNode(text.slice(last, match.index)));
    const element = document.createElement(match[1] ? 'strong' : 'a');
    element.textContent = match[1] || match[2];
    if (match[2]) {
      element.href = match[2];
      element.target = '_blank';
      element.rel = 'noopener noreferrer';
    }
    parent.append(element);
    last = match.index + match[0].length;
  }
  parent.append(document.createTextNode(text.slice(last)));
}

function renderGuide(text) {
  let paragraph = null;
  let list = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) {
      paragraph = null;
      list = null;
      continue;
    }
    const heading = /^(#{1,2})\s+(.+)$/.exec(line);
    const item = /^(?:([-])|(\d+)\.)\s+(.+)$/.exec(line);
    if (heading) {
      list = null;
      paragraph = document.createElement(`h${heading[1].length}`);
      appendInline(paragraph, heading[2]);
      article.append(paragraph);
      paragraph = null;
    } else if (item) {
      paragraph = null;
      const tag = item[1] ? 'ul' : 'ol';
      if (!list || list.localName !== tag) {
        list = document.createElement(tag);
        article.append(list);
      }
      const li = document.createElement('li');
      appendInline(li, item[3]);
      list.append(li);
    } else {
      list = null;
      if (!paragraph) {
        paragraph = document.createElement('p');
        article.append(paragraph);
      } else {
        paragraph.append(document.createElement('br'));
      }
      appendInline(paragraph, line);
    }
  }
}

fetch('modelle/START_HIER.md').then(response => {
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}).then(text => {
  article.replaceChildren();
  renderGuide(text);
}).catch(error => {
  console.error('Bauanleitung konnte nicht geladen werden:', error);
  article.textContent = 'Die Bauanleitung konnte nicht geladen werden. Bitte versuche es erneut.';
});
