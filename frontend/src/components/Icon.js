(function () {
  const paths = {
    compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm4 5-3 5-5 3 3-5 5-3Z',
    search: 'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15ZM16 16l5 5',
    book: 'M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H3V4Zm9 3a3 3 0 0 1 3-3h5v15h-4a4 4 0 0 0-4 2',
    edit: 'm15 4 5 5M4 20l5-1L21 7l-5-5L4 14v6Z',
    settings: 'M4 6h16M4 12h16M4 18h16M8 3v6M16 9v6M10 15v6',
    person: 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21v-2a8 8 0 0 1 16 0v2',
    plus: 'M12 4v16M4 12h16',
    close: 'm6 6 12 12M6 18 18 6',
    menu: 'M4 6h16M4 12h16M4 18h16',
    sparkle: 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z',
    logout: 'M9 4H4v16h5M9 12h12m-4-4 4 4-4 4',
    chevron: 'm8 4 8 8-8 8',
    filter: 'M4 6h16M7 12h10M10 18h4',
    moon: 'M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z',
  };
  function Icon({name,size=20,...props}) {
    return React.createElement('svg',{width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.6,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true,focusable:false,...props},React.createElement('path',{d:paths[name]||paths.sparkle}));
  }
  window.RPComponents=window.RPComponents||{};
  window.RPComponents.Icon=Icon;
})();
