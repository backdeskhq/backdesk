// The note of the public demo (public.js), shown over the admin panel: what this page is, a few things to try and
// the way to the docs. It is not part of Backdesk: the panel you install has nothing of the kind.
(function () {
  var script = document.currentScript;
  if (!script || document.getElementById('demo-bar')) {
    return;
  }
  var mount = script.getAttribute('data-mount');
  var site = script.getAttribute('data-site');
  var SOURCE_URL = 'https://github.com/backdeskhq/backdesk/tree/main/examples/sqlite';

  var css = [
    '#demo-bar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147483000;font:13px/1.45 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#e8e8ee;max-width:calc(100vw - 24px)}',
    '#demo-bar *{box-sizing:border-box}',
    '#demo-bar .pill{display:flex;align-items:center;gap:4px;padding:5px;border-radius:999px;background:#101014;border:1px solid #34343f;box-shadow:0 8px 30px rgba(0,0,0,.45)}',
    '#demo-bar .dot{width:8px;height:8px;border-radius:50%;background:#34d399;margin:0 2px 0 9px;flex:none;box-shadow:0 0 0 3px rgba(52,211,153,.18)}',
    '#demo-bar .label{padding:0 8px 0 4px;white-space:nowrap;color:#b9b9c6}',
    '#demo-bar button,#demo-bar a.button{appearance:none;border:0;border-radius:999px;padding:6px 12px;font:inherit;font-weight:500;cursor:pointer;text-decoration:none;white-space:nowrap;display:inline-flex;align-items:center}',
    '#demo-bar .ghost{background:#23232b;color:#e8e8ee}',
    '#demo-bar .ghost:hover{background:#2e2e38}',
    '#demo-bar .primary{background:#5b6ff0;color:#fff}',
    '#demo-bar .primary:hover{background:#6b7df5}',
    '#demo-bar .close{background:transparent;color:#8a8a99;padding:6px 9px}',
    '#demo-bar .close:hover{color:#e8e8ee}',
    '#demo-bar .card{position:absolute;left:50%;bottom:calc(100% + 10px);transform:translateX(-50%);width:min(430px,calc(100vw - 24px));background:#101014;border:1px solid #34343f;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.55);padding:16px;max-height:calc(100vh - 80px);overflow:auto}',
    '#demo-bar .card[hidden]{display:none}',
    '@keyframes demo-bar-in{from{opacity:0;transform:translateX(-50%) translateY(8px)}to{opacity:1;transform:translateX(-50%)}}',
    '#demo-bar .card{animation:demo-bar-in .18s ease-out}',
    '@media (prefers-reduced-motion:reduce){#demo-bar .card{animation:none}}',
    '#demo-bar h2{margin:0;font-size:15px;font-weight:600;color:#fff}',
    '#demo-bar p{margin:6px 0 0;color:#b9b9c6}',
    '#demo-bar ol{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:2px}',
    '#demo-bar li button{width:100%;display:grid;grid-template-columns:22px 1fr;gap:10px;text-align:left;white-space:normal;border-radius:9px;padding:8px;background:transparent;color:inherit;font-weight:400;align-items:start}',
    '#demo-bar li button:hover{background:#1c1c23}',
    '#demo-bar li .n{width:22px;height:22px;border-radius:50%;background:#23232b;color:#b9b9c6;font-size:12px;display:flex;align-items:center;justify-content:center}',
    '#demo-bar li.done .n{background:rgba(52,211,153,.16);color:#34d399}',
    '#demo-bar li strong{display:block;font-weight:500;color:#fff}',
    '#demo-bar li span.t{display:block;color:#9a9aa8;font-size:12.5px}',
    '#demo-bar .foot{margin-top:12px;padding-top:12px;border-top:1px solid #26262f;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:space-between}',
    '#demo-bar .foot a.link{color:#9aa7ff;text-decoration:none}',
    '#demo-bar .foot a.link:hover{text-decoration:underline}',
    '#demo-bar code{font:12px ui-monospace,SFMono-Regular,Menlo,monospace;background:#1c1c23;border:1px solid #2a2a34;border-radius:6px;padding:2px 6px;color:#e8e8ee}',
    '@media (max-width:560px){#demo-bar .label{display:none}#demo-bar .dot{margin-left:7px}}'
  ].join('');

  var el = function (tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === 'text') {
        node.textContent = attrs[key];
      }
      else {
        node.setAttribute(key, attrs[key]);
      }
    });
    (children || []).forEach(function (child) {
      node.appendChild(child);
    });
    return node;
  };

  // Moves inside the panel without loading the page again: its router listens to the history
  var go = function (path, then) {
    window.history.pushState({}, '', mount + path);
    window.dispatchEvent(new PopStateEvent('popstate'));
    if (then) {
      setTimeout(then, 500);
    }
  };

  var clickButton = function (text) {
    var buttons = document.querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      if (buttons[i].textContent.indexOf(text) !== -1 && !buttons[i].closest('#demo-bar')) {
        buttons[i].click();
        return;
      }
    }
  };

  var steps = [
    {
      agents: true,
      title: 'Approve what the AI agent asked for',
      text: 'An agent connected to the MCP server reads the data, but its actions wait for a person. Three are waiting for you.',
      run: function () {
        go('/settings/agents', function () {
          clickButton('Pending approvals');
        });
      }
    },
    {
      title: 'Refund an invoice',
      text: 'Open a paid invoice: "Refund" is a function of the app, shown as a button. Segments and columns come from the code too.',
      run: function () {
        go('/data/invoices/all');
      }
    },
    {
      title: 'Read the dashboards',
      text: 'Revenue, Customers, Support: each chart is one query written in the config file.',
      run: function () {
        go('/dashboard/customers');
      }
    },
    {
      title: 'See who did what',
      text: 'Every create, update, delete and action lands in the activity feed, where the team also talks.',
      run: function () {
        go('/collaboration/all');
      }
    },
    {
      agents: true,
      title: 'Connect Claude or Cursor to this sandbox',
      text: 'Create an agent key and give your AI client the MCP endpoint of this page. It works from your machine, right now.',
      run: function () {
        go('/settings/agents');
      }
    }
  ];

  // Without a Pro license on the server of the demo, there is no agent to show
  if (script.getAttribute('data-agents') !== 'on') {
    steps = steps.filter(function (step) {
      return !step.agents;
    });
  }

  var seen = {};
  try {
    seen = JSON.parse(window.sessionStorage.getItem('demo-bar-seen') || '{}');
  }
  catch (e) {
    seen = {};
  }
  var remember = function (key, value) {
    seen[key] = value;
    try {
      window.sessionStorage.setItem('demo-bar-seen', JSON.stringify(seen));
    }
    catch (e) {
      // Storage refused: the note simply forgets
    }
  };

  var list = el('ol');
  steps.forEach(function (step, index) {
    var item = el('li', seen['step' + index] ? { class: 'done' } : {});
    var number = el('span', { class: 'n', text: seen['step' + index] ? '✓' : String(index + 1) });
    var button = el('button', { type: 'button' }, [
      number,
      el('span', {}, [el('strong', { text: step.title }), el('span', { class: 't', text: step.text })])
    ]);
    button.addEventListener('click', function () {
      remember('step' + index, true);
      item.className = 'done';
      number.textContent = '✓';
      toggle(false);
      step.run();
    });
    item.appendChild(button);
    list.appendChild(item);
  });

  var card = el('div', { class: 'card', role: 'region', 'aria-label': 'About this demo' }, [
    el('h2', { text: 'This is a live Backdesk admin panel' }),
    el('p', { text: 'Orvana is a made-up SaaS. You are its admin, on your own copy of the data: change anything, it is deleted after an hour without a visit.' }),
    list,
    el('div', { class: 'foot' }, [
      el('span', {}, [el('code', { text: 'npm install backdesk' })]),
      el('a', { class: 'link', href: SOURCE_URL, target: '_blank', rel: 'noopener', text: 'The code of this demo' })
    ])
  ]);

  var tryButton = el('button', { type: 'button', class: 'ghost', 'aria-expanded': 'false', text: 'What to try' });
  var closeButton = el('button', { type: 'button', class: 'close', 'aria-label': 'Hide this note', text: '✕' });

  var root = el('div', { id: 'demo-bar' }, [
    el('style', { text: css }),
    card,
    el('div', { class: 'pill' }, [
      el('span', { class: 'dot' }),
      el('span', { class: 'label', text: 'Live demo of Backdesk' }),
      tryButton,
      el('a', { class: 'button primary', href: site + '/docs/', target: '_blank', rel: 'noopener', text: 'Install it' }),
      closeButton
    ])
  ]);

  var toggle = function (open) {
    card.hidden = !open;
    tryButton.setAttribute('aria-expanded', open ? 'true' : 'false');
  };

  tryButton.addEventListener('click', function () {
    toggle(card.hidden);
  });
  closeButton.addEventListener('click', function () {
    root.remove();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      toggle(false);
    }
  });
  document.addEventListener('click', function (event) {
    if (!card.hidden && !root.contains(event.target)) {
      toggle(false);
    }
  });

  // Opens by itself once per visit, after the visitor had a look at the page behind
  toggle(false);
  if (!seen.opened) {
    setTimeout(function () {
      toggle(true);
      remember('opened', true);
    }, 2500);
  }

  document.body.appendChild(root);
})();
