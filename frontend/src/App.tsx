// src/App.tsx → window.RPApp

(function() {
  const { useState, useCallback, useEffect, useRef } = React;

  function SideNav({currentScreen,onNavigate,username,onLogout,onOpenSettings}) {
    const h=React.createElement,{Icon,ThemeSwitch}=window.RPComponents;
    const [menuOpen,setMenuOpen]=useState(false);
    useEffect(()=>setMenuOpen(false),[currentScreen]);
    const primary=[['Catalog','Discover','compass'],['Search','Search','search'],['SavedStories','Your stories','book'],['MyScenarios','Create scenarios','edit']];
    const secondary=[['Preferences','Preferences','settings'],['PersonasScreen','Personas','person']];
    function go(key){setMenuOpen(false);onNavigate(key);}
    function item([key,label,icon]){return h('button',{key,className:'nav-item '+(currentScreen===key?'active':''),'aria-current':currentScreen===key?'page':undefined,onClick:()=>go(key)},h(Icon,{name:icon,size:20}),h('span',{className:'nav-label'},label),key==='MyScenarios'&&h('span',{className:'nav-mobile-label'},'Create'));}
    useEffect(()=>{
      if(!menuOpen)return;
      const panel=document.getElementById('account-panel'),toggle=document.querySelector('.mobile-menu-toggle'),main=document.querySelector('main.content-area');
      if(main)main.inert=true;
      panel?.querySelector('button')?.focus();
      const close=e=>{
        if(e.key==='Escape'){setMenuOpen(false);toggle?.focus();}
        if(e.key==='Tab'){
          const controls=[toggle,...Array.from(panel?.querySelectorAll('button,select')||[])].filter(Boolean);
          const first=controls[0],last=controls[controls.length-1];
          if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
          else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
        }
      };
      window.addEventListener('keydown',close);return()=>{window.removeEventListener('keydown',close);if(main)main.inert=false;};
    },[menuOpen]);
    return h('aside',{className:'sidenav'},
      h('div',{className:'brand-row'},h('button',{className:'sidenav-brand',onClick:()=>go('Catalog'),'aria-label':'fable home'},'fable.',h('small',null,'A PLACE TO BECOME')),h('button',{className:'mobile-menu-toggle','aria-expanded':menuOpen,'aria-controls':'account-panel','aria-label':menuOpen?'Close account menu':'Account and settings',onClick:()=>setMenuOpen(!menuOpen)},h(Icon,{name:menuOpen?'close':'menu'}))),
      h('span',{className:'nav-section-label'},'YOUR IMAGINATION, UNLIMITED'),
      h('nav',{className:'sidenav-items','aria-label':'Main navigation'},primary.map(item)),
      h('div',{id:'account-panel',className:'nav-account-panel '+(menuOpen?'is-open':'')},h('nav',{className:'nav-secondary','aria-label':'Personal settings'},secondary.map(item)),
        h('div',{className:'sidebar-account'},h('div',{className:'account-identity'},h('span',{className:'account-avatar','aria-hidden':true},username?.charAt(0)?.toUpperCase()||'F'),h('div',null,h('strong',{title:username},username),h('small',null,'Your personal story space'))),h(ThemeSwitch),
          h('button',{className:'sidebar-setting',onClick:()=>{setMenuOpen(false);onOpenSettings();}},h(Icon,{name:'settings',size:16}),'Server settings'),h('button',{className:'sidebar-setting logout-button',onClick:onLogout},h(Icon,{name:'logout',size:16}),'Log out'))));
  }

  function ServerSettingsModal({ onClose, onChanged }) {
    const [url, setUrl] = useState(window.RPApi.getApiBase ? window.RPApi.getApiBase() : 'http://localhost:8000');
    const [error,setError] = useState(null);
    const Modal = window.RPComponents && window.RPComponents.Modal;

    function handleSave() {
      try {
        if (window.RPUnsaved && !window.confirm('Changing servers discards unsaved changes and signs you out. Continue?')) return;
        const changed = window.RPApi.setApiBase(url.trim());
        if (changed) onChanged?.();
        onClose();
      } catch (error) { setError(error.message); }
    }

    const footer = React.createElement(
      React.Fragment, null,
      React.createElement('button', { className: 'btn-secondary', onClick: onClose }, 'Cancel'),
      React.createElement('button', { className: 'btn-primary', onClick: handleSave }, 'Save URL')
    );

    return React.createElement(
      Modal,
      { title: 'Server Configuration', onClose, footer },
      React.createElement(window.RPComponents.ErrorBanner,{error}),
      React.createElement('p', { style: { fontSize: '0.875rem', color: 'var(--color-text-muted)' } },
        'Choose a trusted server. Changing the server signs you out; your existing key will not be sent to the new server.'),
      React.createElement(
        'div', { className: 'input-group', style: { marginTop: '12px' } },
        React.createElement('label', { className: 'label', htmlFor: 'server-url' }, 'Backend API URL'),
        React.createElement('input', {
          id: 'server-url', className: 'input', value: url,
          onChange: e => setUrl(e.target.value), placeholder: 'http://localhost:8000',
          autoFocus: true
        })
      )
    );
  }

  function App() {
    const session = window.RPSession.getSession();
    const [user, setUser] = useState(session);
    const [showSettings, setShowSettings] = useState(false);
    const initialRoute=window.RPNavigation.fromHash(window.location.hash)||window.RPSession.getNavState()||{screen:'Catalog',params:{}};
    const [screen, setScreen] = useState(() => {
      if (!session) return 'Auth';
      return initialRoute.screen || 'Catalog';
    });
    const [screenParams, setScreenParams] = useState(() => {
      return initialRoute.params || {};
    });

    const activeHash=useRef(window.RPNavigation.toHash(screen,screenParams));
    function commitRoute(screenName,params={}) {
      setScreen(screenName);setScreenParams(params);
      activeHash.current=window.RPNavigation.toHash(screenName,params);
      window.RPSession.setNavState({screen:screenName,params});
    }
    const navigate=useCallback((screenName,params={},options={})=>{
      if(window.RPUnsaved&&!window.confirm('Discard unsaved scenario changes?'))return;
      const hash=window.RPNavigation.toHash(screenName,params);
      window.history[options.replace?'replaceState':'pushState'](null,'',hash);
      commitRoute(screenName,params);
    },[]);
    useEffect(()=>{
      const back=()=>{
        if(!window.RPSession.getSession())return;
        if(window.location.hash===activeHash.current)return;
        if(window.RPUnsaved&&!window.confirm('Discard unsaved scenario changes?')){window.history.pushState(null,'',activeHash.current);return;}
        const route=window.RPNavigation.fromHash(window.location.hash)||{screen:'Catalog',params:{}};
        commitRoute(route.screen,route.params);
      };
      window.addEventListener('popstate',back);window.addEventListener('hashchange',back);
      return()=>{window.removeEventListener('popstate',back);window.removeEventListener('hashchange',back);};
    },[]);
    useEffect(()=>{
      if(user&&!window.RPNavigation.fromHash(window.location.hash))window.history.replaceState(null,'',activeHash.current);
    },[!!user]);
    useEffect(()=>{const heading=document.querySelector('.page-intro h1,.page-title');if(heading){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}},[screen]);
    function handleAuth(userData) {
      setUser(userData);
      const route=window.RPNavigation.fromHash(window.location.hash)||{screen:'Catalog',params:{}};
      navigate(route.screen,route.params,{replace:true});
    }

    function resetSession() {
      window.RPSession.clearAll();
      window.history.replaceState(null,'',window.location.pathname+window.location.search);
      setUser(null);
      setScreen('Auth');
      setScreenParams({});
    }

    useEffect(()=>{window.addEventListener('rp:unauthorized',resetSession);return()=>window.removeEventListener('rp:unauthorized',resetSession);},[]);
    function handleLogout() {
      if (window.RPUnsaved && !window.confirm('Discard unsaved scenario changes and sign out?')) return;
      resetSession();
    }
    const { AuthScreen, MyScenarios, ScenarioEditor, Catalog, Search, SavedStories, ChatScreen, Preferences, PersonasScreen, MemoryScreen } = window.RPScreens || {};

    // Not authenticated
    if (!user) {
      return React.createElement(
        React.Fragment, null,
        React.createElement('div',{className:'auth-appearance'},React.createElement(window.RPComponents.ThemeSwitch)),
        React.createElement(AuthScreen, { onAuth: handleAuth }),
        showSettings && React.createElement(ServerSettingsModal, { onClose: () => setShowSettings(false), onChanged: resetSession })
      );
    }

    // Secondary screens (full-width, no sidenav)
    if (screen === 'ScenarioEditor') {
      return React.createElement(
        'div',
        { className: 'app-layout app-layout-full' },
        React.createElement(
          'div',
          { className: 'content-area' },
          React.createElement(
            'div',
            { className: 'topbar' },
            React.createElement('span', { className: 'topbar-username' }, user.username),
            React.createElement(window.RPComponents.ThemeSwitch),
            React.createElement('button', { className: 'btn-ghost btn-sm', onClick: handleLogout }, 'Log Out')
          ),
          React.createElement(
            'div',
            { className: 'content-scroll' },
            React.createElement(ScenarioEditor, {
              key: screenParams.scenarioId,
              scenarioId: screenParams.scenarioId,
              onBack: () => navigate('MyScenarios'),
            })
          )
        ),
        showSettings && React.createElement(ServerSettingsModal, { onClose: () => setShowSettings(false), onChanged: resetSession })
      );
    }

    if (screen === 'ChatScreen') {
      return React.createElement(
        'div',
        { style: { height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' } },
        React.createElement(ChatScreen, {
          key: screenParams.conversationId,
          conversationId: screenParams.conversationId,
          onNavigate: navigate,
        }),
        showSettings && React.createElement(ServerSettingsModal, { onClose: () => setShowSettings(false), onChanged: resetSession })
      );
    }

    if (screen === 'MemoryScreen') {
      return React.createElement(
        'div',
        { className: 'app-layout app-layout-full' },
        React.createElement(
          'div',
          { className: 'content-area' },
          React.createElement(
            'div',
            { className: 'topbar' },
            React.createElement('span', { className: 'topbar-username' }, user.username),
            React.createElement(window.RPComponents.ThemeSwitch),
            React.createElement('button', { className: 'btn-ghost btn-sm', onClick: handleLogout }, 'Log Out')
          ),
          React.createElement(
            'div',
            { className: 'content-scroll' },
            React.createElement(MemoryScreen, {
              conversationId: screenParams.conversationId,
              onBack: () => screenParams.returnTo
                ? navigate(screenParams.returnTo, screenParams.returnParams)
                : navigate('ChatScreen', { conversationId: screenParams.conversationId }),
            })
          )
        ),
        showSettings && React.createElement(ServerSettingsModal, { onClose: () => setShowSettings(false), onChanged: resetSession })
      );
    }

    // Main screens with sidebar navigation
    function renderScreen() {
      switch (screen) {
        case 'MyScenarios':    return React.createElement(MyScenarios, { onNavigate: navigate });
        case 'Search': return React.createElement(Search, {params:screenParams,onNavigate:navigate});
        case 'Catalog':        return React.createElement(Catalog, { onNavigate: navigate });
        case 'SavedStories':   return React.createElement(SavedStories, { onNavigate: navigate });
        case 'Preferences':    return React.createElement(Preferences, null);
        case 'PersonasScreen': return React.createElement(PersonasScreen, null);
        default:               return React.createElement(Catalog, { onNavigate: navigate });
      }
    }

    return React.createElement(
      'div',
      { className: 'app-layout' },
      React.createElement('a',{className:'skip-link',href:'#main-content',onClick:e=>{e.preventDefault();document.getElementById('main-content')?.focus();}},'Skip to content'),
      React.createElement(SideNav, {
        currentScreen: screen,
        onNavigate: navigate,
        username: user.username,
        onLogout: handleLogout,
        onOpenSettings: () => setShowSettings(true),
      }),
      React.createElement(
        'main',
        { id:'main-content',tabIndex:-1,className: 'content-area' },
        React.createElement(
          'div',
          { className: 'content-scroll' },
          renderScreen()
        )
      ),
      showSettings && React.createElement(ServerSettingsModal, { onClose: () => setShowSettings(false), onChanged: resetSession })
    );
  }

  window.RPApp = { App };
})();
