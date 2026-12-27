/* Ausschließlich Darstellung. Die Spiel- und Speicherlogik bleibt in app.js. */
'use strict';
(function(){
  const players=document.getElementById('activePlayers');
  const teamPicker=document.getElementById('teamPicker');
  const announcements=document.getElementById('announcementButtons');
  function decoratePlayers(root){
    root.querySelectorAll('.playerBtn').forEach(button=>{
      const name=button.textContent.trim();
      const parts=name.split(/\s+/);
      const initial=(parts.length>1 ? parts[0][0]+parts.at(-1)[0] : name.slice(0,2)).toLocaleUpperCase('de-AT');
      if(button.dataset.initial!==initial)button.dataset.initial=initial;
    });
  }
  function updateSetup(){
    decoratePlayers(players);decoratePlayers(teamPicker);
  }
  function decorateAnnouncements(){
    announcements.querySelectorAll('.choiceBtn').forEach(button=>{
      if(button.querySelector('.announcementName'))return;
      const text=button.textContent;
      button.setAttribute('aria-label',text);
      const split=text.lastIndexOf(' · ');
      const name=document.createElement('span');name.className='announcementName';
      name.textContent=split<0?text:text.slice(0,split);
      button.replaceChildren(name);
      if(split>=0){const badge=document.createElement('span');badge.className='announcementValue';badge.textContent=text.slice(split+3);button.appendChild(badge)}
    });
  }
  const setupObserver=new MutationObserver(updateSetup);
  setupObserver.observe(document.getElementById('gameSetup'),{childList:true,subtree:true});
  const announcementObserver=new MutationObserver(decorateAnnouncements);
  announcementObserver.observe(announcements,{childList:true});
  updateSetup();decorateAnnouncements();
})();

/* Die Darstellung ist unabhängig von Spielständen und Backups. */
(function () {
  const root = document.documentElement;
  const theme = document.getElementById('theme');
  const syncTheme = () => {
    const night = root.hasAttribute('data-night');
    theme.setAttribute('aria-pressed', String(night));
    theme.title = night ? 'Zum Tagmodus' : 'Zum Nachtmodus';
    document.querySelector('meta[name=theme-color]').content = night ? '#19191e' : '#f5efdf';
  };
  syncTheme();
  theme.addEventListener('click', () => {
    const night = root.toggleAttribute('data-night');
    syncTheme();
    try { localStorage.setItem('bs-night', night ? '1' : '0'); } catch {}
  });
})();
