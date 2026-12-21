/* UNYDE's own icon set for the main places in the app. Drawn for UNYDE on a 24 grid with one look:
   a soft filled body (class d), solid accents (class s) and a light highlight from the top left (class h).
   Settings can switch back to the plain outline icons. */
window.UNYDE_UICONS = {
  "house": '<path class="d" d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M10 21v-5.5a2 2 0 0 1 4 0V21"/><path class="h" d="M6.8 10.6 12 6.3"/>',
  "users-round": '<circle class="d" cx="9" cy="8" r="3.6"/><path class="d" d="M2.8 20.5c0-3.4 2.8-6.2 6.2-6.2s6.2 2.8 6.2 6.2z"/><circle cx="16.8" cy="7.2" r="2.6"/><path d="M15.8 13.4c3 .4 5.4 3 5.4 6.6"/><path class="h" d="M7.3 6.4a2.1 2.1 0 0 1 2.2-.8"/>',
  "message-circle": '<path class="d" d="M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.5z"/><circle class="s" cx="8.3" cy="12" r="1.1"/><circle class="s" cx="12" cy="12" r="1.1"/><circle class="s" cx="15.7" cy="12" r="1.1"/><path class="h" d="M7.2 7.4a6 6 0 0 1 3.9-1.9"/>',
  "book-open": '<path class="d" d="M2.8 5.6c3.2-1 6.2-.6 9.2 1.6v13.2c-3-2.1-6-2.6-9.2-1.6z"/><path class="d dd" d="M21.2 5.6c-3.2-1-6.2-.6-9.2 1.6v13.2c3-2.1 6-2.6 9.2-1.6z"/><path class="h" d="M5 7.7c1.9-.4 3.6-.1 5 .8"/>',
  "git-fork": '<circle class="d" cx="6" cy="5" r="2.6"/><circle class="d" cx="18" cy="5" r="2.6"/><circle class="s" cx="12" cy="19" r="2.6"/><path d="M6 7.6v1.9a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V7.6M12 12.5v3.9"/>',
  "calendar-range": '<rect class="d" x="3" y="5" width="18" height="16" rx="2.6"/><path d="M3 10h18M8 3v4M16 3v4"/><path class="s2" d="M7 14h6M11 17.3h6"/><path class="h" d="M5.6 7.6h3.6"/>',
  "route": '<circle class="d" cx="6" cy="19" r="2.6"/><circle class="s" cx="18" cy="5" r="2.6"/><path d="M8.6 19H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.4"/>',
  "layers": '<path class="d" d="M12 3 3 7.5l9 4.5 9-4.5z"/><path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5"/><path class="h" d="M7.2 7.3 12 5"/>',
  "timer": '<circle class="d" cx="12" cy="13.5" r="7.6"/><path d="M10 2.5h4M12 13.5V9.6M18.4 6.6l1.5-1.5"/><circle class="s" cx="12" cy="13.5" r="1.3"/><path class="h" d="M8.2 9.6a5 5 0 0 1 2.9-1.6"/>',
  "kanban-square": '<rect class="d" x="3" y="3" width="18" height="18" rx="3"/><path class="s2" d="M8 7.5v7M12 7.5v4M16 7.5v9"/><path class="h" d="M5.6 5.7h3"/>',
  "map": '<path class="d" d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/><path class="h" d="M5 7.5 8 6.3"/>',
  "compass": '<circle class="d" cx="12" cy="12" r="9"/><path class="s" d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1z"/><path class="h" d="M7.3 7.6a6.4 6.4 0 0 1 3.4-1.9"/>',
  "award": '<circle class="d" cx="12" cy="9" r="6"/><path d="M8.6 14 7 21l5-2.6 5 2.6-1.6-7"/><circle class="s" cx="12" cy="9" r="2.4"/><path class="h" d="M8.7 7.4a3.8 3.8 0 0 1 2-1.8"/>',
  "hand-helping": '<path class="s" d="M12 9.2c-1.1-2-4.4-1.8-4.4.8 0 2.1 2.6 3.7 4.4 4.9 1.8-1.2 4.4-2.8 4.4-4.9 0-2.6-3.3-2.8-4.4-.8z"/><path d="M2.5 15.6c2 0 3.6.5 5 1.5H12a1.5 1.5 0 0 1 0 3H7.6"/><path class="d" d="M2.5 21h3.2l5 .4 6.6-3.6a1.5 1.5 0 0 0-1.5-2.6l-3.4 1.5"/>',
  "calendar-days": '<rect class="d" x="3" y="5" width="18" height="16" rx="2.6"/><path d="M3 10h18M8 3v4M16 3v4"/><circle class="s" cx="8" cy="14" r="1.1"/><circle class="s" cx="12" cy="14" r="1.1"/><circle class="s" cx="16" cy="14" r="1.1"/><circle class="s" cx="8" cy="17.6" r="1.1"/><circle class="s" cx="12" cy="17.6" r="1.1"/><path class="h" d="M5.6 7.6h3.6"/>',
  "shopping-bag": '<path class="d" d="M5 7.5h14l-1.1 13H6.1z"/><path d="M9 10.5V6.2a3 3 0 0 1 6 0v4.3"/><path class="h" d="M7.4 10h2"/>',
  "user-round": '<circle class="d" cx="12" cy="8" r="4.2"/><path class="d" d="M4.5 21a7.5 7.5 0 0 1 15 0z"/><path class="h" d="M10 6.1a2.6 2.6 0 0 1 2.6-.9"/>',
  "file-user": '<path class="d" d="M6.5 2.5H14l5 5v13a1 1 0 0 1-1 1H6.5a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1z"/><path d="M14 2.5v5h5"/><circle class="s" cx="12" cy="12.6" r="2.1"/><path d="M8.6 18.6a3.5 3.5 0 0 1 6.8 0"/>',
  "shield-check": '<path class="d" d="M12 3 19.5 6v5.5c0 4.5-3.2 8.2-7.5 9.5-4.3-1.3-7.5-5-7.5-9.5V6z"/><path d="m8.6 12 2.4 2.4 4.4-4.8"/><path class="h" d="M7 7.6 11 6"/>',
  "badge-check": '<path class="d" d="M12 2.8l2.3 1.7 2.8-.2.9 2.7 2.4 1.5-.9 2.7.9 2.7-2.4 1.5-.9 2.7-2.8-.2L12 21.2l-2.3-1.7-2.8.2-.9-2.7-2.4-1.5.9-2.7-.9-2.7 2.4-1.5.9-2.7 2.8.2z"/><path d="m8.8 12.2 2.2 2.2 4.2-4.6"/>',
  "settings": '<circle class="d" cx="12" cy="12" r="8"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle class="s" cx="12" cy="12" r="3"/>',
  "sparkles": '<path class="d" d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path class="s" d="m19 15 .7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7zM5 3.4l.5 1.4 1.4.5-1.4.5L5 7.2l-.5-1.4-1.4-.5 1.4-.5z"/>',
  "search": '<circle class="d" cx="10.8" cy="10.8" r="7"/><path d="M20.5 20.5 16 16"/><path class="h" d="M7.8 8.6a3.6 3.6 0 0 1 3-1.6"/>',
  "bell": '<path class="d" d="M6 16v-5a6 6 0 0 1 12 0v5l1.6 2.2H4.4z"/><path d="M10 20.6a2 2 0 0 0 4 0"/><path class="h" d="M8.6 9.6a3.6 3.6 0 0 1 2.4-2.3"/>',
  "layout-grid": '<rect class="d" x="3" y="3" width="7.5" height="7.5" rx="2"/><rect class="s" x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect class="d" x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect class="d" x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  "flame": '<path class="d" d="M12 21.5c-3.9 0-7-2.8-7-6.6 0-3.4 2.5-5.4 4-7.9.8 1.8 1.8 2.6 3 3 0-2.6.8-5 3-7.5.2 3.5 4 6.5 4 11.4 0 4.6-3.1 7.6-7 7.6z"/><path class="s" d="M12 18.6c-1.4 0-2.5-1-2.5-2.4 0-1.5 1.3-2.3 2.5-3.8 1.2 1.5 2.5 2.3 2.5 3.8 0 1.4-1.1 2.4-2.5 2.4z"/>',
  "graduation-cap": '<path class="d" d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6 11.2v4.4c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.4M21.5 9v5.2"/><path class="h" d="M7 8.8 12 6.6"/>'
};
