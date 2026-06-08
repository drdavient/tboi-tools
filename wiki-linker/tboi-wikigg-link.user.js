// ==UserScript==
// @name         Isaac wiki.gg item title links
// @namespace    https://local.codex/tboi
// @version      1.1.0
// @description  Makes item titles in tboi.com and IsaacGuru item panels link to bindingofisaacrebirth.wiki.gg.
// @author       Dave Cooper + Codex
// @match        http://tboi.com/*
// @match        https://tboi.com/*
// @match        http://www.tboi.com/*
// @match        https://www.tboi.com/*
// @match        http://platinumgod.co.uk/*
// @match        https://platinumgod.co.uk/*
// @match        http://isaacguru.com/*
// @match        https://isaacguru.com/*
// @match        http://www.isaacguru.com/*
// @match        https://www.isaacguru.com/*
// @include      *://tboi.com*
// @include      *://www.tboi.com*
// @include      *://platinumgod.co.uk*
// @include      *://isaacguru.com*
// @include      *://www.isaacguru.com*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  window.__tboiWikiggLinkLoaded = true;

  var WIKI_PAGE_BASE = 'https://bindingofisaacrebirth.wiki.gg/wiki/';

  // tboi.com titles mostly match wiki.gg page titles. Keep this small and explicit
  // for cases where the rendered cheat-sheet title differs from the canonical page.
  var TITLE_OVERRIDES = {
    'Gemini': 'Gemini (Item)',
    'Little Horn': 'Little Horn (Item)',
    'Steven': 'Steven (Item)'
  };

  function getItemTitle(titleElement) {
    var link = titleElement.querySelector('.tboi-wikigg-title-link');

    return (link || titleElement).textContent.replace(/\s+/g, ' ').trim();
  }

  function getWikiPageTitle(itemTitle) {
    return TITLE_OVERRIDES[itemTitle] || itemTitle;
  }

  function toWikiPath(pageTitle) {
    return encodeURIComponent(pageTitle.replace(/\s+/g, '_')).replace(/%2F/g, '/');
  }

  function getIsaacGuruWikiUrl(titleElement) {
    var description = titleElement.closest('#desc');
    var existingWikiLink = description && description.querySelector(
      'a[href^="https://bindingofisaacrebirth.wiki.gg/wiki/"]:not(.tboi-wikigg-title-link)'
    );

    return existingWikiLink && existingWikiLink.href;
  }

  function getWikiUrl(itemTitle, titleElement) {
    var existingIsaacGuruUrl = getIsaacGuruWikiUrl(titleElement);

    if (existingIsaacGuruUrl) {
      return existingIsaacGuruUrl;
    }

    return WIKI_PAGE_BASE + toWikiPath(getWikiPageTitle(itemTitle));
  }

  function stopTboiPopupHandlers(event) {
    event.stopPropagation();
  }

  function linkifyTitle(titleElement) {
    if (titleElement.dataset.wikiggLinked === 'true') {
      return;
    }

    var itemTitle = getItemTitle(titleElement);

    if (!itemTitle) {
      return;
    }

    var link = document.createElement('a');
    link.className = 'tboi-wikigg-title-link';
    link.href = getWikiUrl(itemTitle, titleElement);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.title = 'Open "' + itemTitle + '" on bindingofisaacrebirth.wiki.gg';
    link.textContent = itemTitle;
    link.addEventListener('click', stopTboiPopupHandlers);
    link.addEventListener('mouseup', stopTboiPopupHandlers);
    link.addEventListener('mousedown', stopTboiPopupHandlers);

    titleElement.textContent = '';
    titleElement.appendChild(link);
    titleElement.dataset.wikiggLinked = 'true';
  }

  function enhancePopup(popup) {
    popup.querySelectorAll('.item-title').forEach(linkifyTitle);
  }

  function enhanceIsaacGuruDescription(description) {
    description.querySelectorAll('.item-name').forEach(linkifyTitle);
  }

  function addStyles() {
    var style = document.createElement('style');
    style.textContent = [
      '.itm-popup .tboi-wikigg-title-link {',
      '  color: inherit;',
      '  cursor: pointer;',
      '  text-decoration: underline;',
      '  text-decoration-thickness: 1px;',
      '  text-underline-offset: 3px;',
      '}',
      '#desc .item-name .tboi-wikigg-title-link {',
      '  color: inherit;',
      '  cursor: pointer;',
      '  text-decoration: underline;',
      '  text-decoration-thickness: 1px;',
      '  text-underline-offset: 3px;',
      '}',
      '.itm-popup .tboi-wikigg-title-link:hover,',
      '.itm-popup .tboi-wikigg-title-link:focus {',
      '  color: #9bcd35;',
      '}'
    ].join('\n');

    document.head.appendChild(style);
  }

  function observePopup(popup) {
    enhancePopup(popup);

    new MutationObserver(function () {
      enhancePopup(popup);
    }).observe(popup, {
      childList: true,
      subtree: true
    });
  }

  function observeIsaacGuruDescription(description) {
    enhanceIsaacGuruDescription(description);

    new MutationObserver(function () {
      enhanceIsaacGuruDescription(description);
    }).observe(description, {
      childList: true,
      subtree: true
    });
  }

  function waitForElement(selector, callback) {
    var element = document.querySelector(selector);

    if (element) {
      callback(element);
      return;
    }

    var documentObserver = new MutationObserver(function () {
      var laterElement = document.querySelector(selector);

      if (laterElement) {
        documentObserver.disconnect();
        callback(laterElement);
      }
    });

    documentObserver.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  function init() {
    addStyles();

    if (location.hostname.indexOf('isaacguru.com') !== -1) {
      waitForElement('#desc', observeIsaacGuruDescription);
    }

    waitForElement('#popup', observePopup);
  }

  init();
}());
