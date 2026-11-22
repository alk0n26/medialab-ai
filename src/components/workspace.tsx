'use client';
import { useEffect, useRef, useState } from 'react';
import { AlignLeft, BookOpen, Check, CheckCheck, ChevronRight, Copy, Download, FileText, History, Info, Layers3, ListFilter, LoaderCircle, Menu, MessagesSquare, Plus, Search, ShieldCheck, SlidersHorizontal, Sparkles, Trash2, Type, WandSparkles, X } from 'lucide-react';
import { tools, styles, exampleText, requestSchema, type Generation, type ToolId } from '@/lib/tools';
import { demoResults } from '@/lib/demo';
import { loadHistory, saveHistory } from '@/lib/history';
import { FormattedText } from './formatted-text';
const icons = {Type, AlignLeft, MessagesSquare, ListFilter, SlidersHorizontal};
type Status = {ready: boolean; message: string};
export function Workspace() {
  const [selected, setSelected] = useState<ToolId>('headlines');
  const [view, setView] = useState<'editor' | 'history' | 'guide'>('editor');
  const [text, setText] = useState('');
  const [style, setStyle] = useState<typeof styles[number]>('Информационный');
  const [audience, setAudience] = useState('Широкая аудитория');
  const [status, setStatus] = useState<Status | null>(null);
  const [items, setItems] = useState<Generation[]>([]);
  const [result, setResult] = useState<Generation | null>(null);
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [mobileNav, setMobileNav] = useState(false);
  const [copied, setCopied] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const tool = tools.find(t => t.id === selected)!;
  useEffect(() => {
    try {setItems(loadHistory());} catch {setNotice('Не удалось прочитать историю. Новые результаты доступны до закрытия страницы.');}
    fetch('/api/status').then(r => {if (!r.ok) throw new Error(); return r.json();}).then(setStatus).catch(() => setStatus({ready:false, message:'Не удалось проверить подключение к ИИ. Обновите страницу или изучите пример.'}));
    return () => controller.current?.abort();
  }, []);
  function persist(next: Generation[]) {
    const trimmed = next.slice(0,50); setItems(trimmed);
    try {saveHistory(trimmed);} catch {setNotice('Память браузера недоступна или заполнена. Скачайте результат в PDF, чтобы сохранить его.');}
  }
  function choose(id: ToolId) {if (busy) return; setSelected(id); setView('editor'); setResult(null); setError(''); setMobileNav(false);}
  function newMaterial() {if (busy) return; setView('editor'); setText(''); setResult(null); setError(''); setMobileNav(false);}
  function addResult(item: Generation) {setResult(item); persist([item, ...items]);}
  function demo() {
    setText(exampleText); setStyle('Живой и разговорный'); setAudience('Широкая аудитория'); setError('');
    addResult({id: crypto.randomUUID(), tool:selected, text:exampleText, style:'Живой и разговорный', audience:'Широкая аудитория', result:demoResults[selected], createdAt:new Date().toISOString(), demo:true});
  }
  async function generate(event: React.FormEvent) {
    event.preventDefault(); setError(''); setNotice('');
    const parsed = requestSchema.safeParse({tool:selected, text, style, audience});
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      if (parsed.error.issues[0].path[0] === 'text') {
        const field = document.getElementById('source');
        field?.scrollIntoView({block:'center', behavior:'auto'});
        field?.focus({preventScroll:true});
      }
      return;
    }
    if (!status?.ready) {setError(status?.message || 'Подключение к ИИ ещё проверяется.'); return;}
    setBusy(true); controller.current = new AbortController();
    const timeout = setTimeout(() => controller.current?.abort(), 55000);
    try {
      const response = await fetch('/api/generate', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(parsed.data), signal:controller.current.signal});
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Не удалось создать материал.');
      if (typeof payload.result !== 'string') throw new Error('Сервер вернул некорректный ответ.');
      addResult({...parsed.data, id:crypto.randomUUID(), result:payload.result, createdAt:new Date().toISOString(), demo:false, cached:payload.cached, tokens:payload.tokens});
    } catch (e) {setError(e instanceof Error && e.name === 'AbortError' ? 'Запрос остановлен. Уже отправленный запрос может учитываться провайдером в расходах.' : e instanceof Error ? e.message : 'Ошибка соединения. Попробуйте снова.');}
    finally {clearTimeout(timeout); setBusy(false); controller.current = null;}
  }
  async function copy() {
    if (!result) return;
    try {await navigator.clipboard.writeText(result.result); setCopied(true); setTimeout(()=>setCopied(false),2000);} catch {setNotice('Копирование недоступно. Выделите и скопируйте текст результата.');}
  }
  async function pdf(item: Generation) {
    setPdfBusy(true);
    try {const { exportPDF } = await import('@/lib/pdf'); await exportPDF(item);} catch (e) {setNotice(e instanceof Error ? e.message : 'Не удалось создать PDF.');} finally {setPdfBusy(false);}
  }
  function restore(item: Generation) {setSelected(item.tool); setText(item.text); setStyle(item.style); setAudience(item.audience); setResult(item); setView('editor'); setError('');}
  const visible = items.filter(i => (filter === 'all' || i.tool === filter) && `${i.text} ${i.result}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="app-shell"><a className="skip-link" href="#main-content">Перейти к содержимому</a>
    <aside className={`sidebar ${mobileNav ? 'is-open' : ''}`}>
      <a href="/" className="brand" aria-label="MediaLab AI — главная"><span className="brand-mark"><Layers3 size={24}/></span><span>MediaLab<span className="ai-tag">AI</span></span></a>
      <div className="workspace-label"><span className="workspace-avatar">M</span><div>Личная редакция<small>Рабочее пространство</small></div><span className="student-tag">STUDENT</span></div>
      <button className="new-button" onClick={newMaterial} disabled={busy}><Plus size={18}/>Новый материал</button>
      <p className="nav-label">ИНСТРУМЕНТЫ</p>
      <nav aria-label="Инструменты редакции">{tools.map(t => {const Icon = icons[t.icon]; return <button key={t.id} className={`nav-item ${view === 'editor' && selected === t.id ? 'active' : ''}`} onClick={() => choose(t.id)} disabled={busy} aria-current={view === 'editor' && selected === t.id ? 'page' : undefined}><Icon size={19}/><span>{t.name}</span>{t.id === selected && view === 'editor' && <span className="active-dot"/>}</button>;})}</nav>
      <div className="nav-divider"/><nav aria-label="Материалы"><button className={`nav-item ${view === 'history' ? 'active' : ''}`} onClick={() => {setView('history'); setMobileNav(false);}} disabled={busy}><History size={19}/><span>История материалов</span><span className="count">{items.length}</span></button><button className={`nav-item ${view === 'guide' ? 'active' : ''}`} onClick={()=>{setView('guide'); setMobileNav(false);}} disabled={busy}><BookOpen size={19}/>Как это работает</button></nav>
      <div className="sidebar-bottom"><div className="sidebar-note"><Sparkles size={20}/><strong>Ваш замысел. Помощь ИИ.</strong><p>Меньше рутины — больше времени на хорошие истории.</p></div><div className="profile"><span className="profile-avatar">Р</span><div>Редактор<small>Локальный профиль</small></div><ShieldCheck size={18}/></div></div>
    </aside>
    {mobileNav && <button className="nav-overlay" aria-label="Закрыть меню" onClick={()=>setMobileNav(false)}/>}
    <main className="main" id="main-content">
      <header className="topbar"><div className="breadcrumbs"><button className="mobile-menu icon-button" aria-label="Открыть меню" onClick={()=>setMobileNav(!mobileNav)}><Menu size={22}/></button><span>Рабочее пространство</span><ChevronRight size={14}/><strong>{view === 'history' ? 'История' : view === 'guide' ? 'Руководство' : tool.name}</strong></div><span className="edition"><span/>УЧЕБНАЯ МЕДИАЛАБОРАТОРИЯ</span></header>
      <div className="page-content">
        {notice && <div className="notice" role="status"><Info size={18}/><span>{notice}</span><button className="icon-button" aria-label="Закрыть уведомление" onClick={()=>setNotice('')}><X size={16}/></button></div>}
        {view === 'editor' && <>
          <div className="page-heading"><div><div className="eyebrow"><span/>ВАША ТВОРЧЕСКАЯ РЕДАКЦИЯ</div><h1>От факта к <em>истории.</em></h1><p>Вы находите важное. Мы помогаем об этом рассказать.</p></div><span className="heading-badge"><WandSparkles size={17}/>5 инструментов для ваших идей</span></div>
          <div className="tool-grid" aria-label="Выбор инструмента">{tools.map(t => {const Icon=icons[t.icon]; return <button key={t.id} onClick={()=>choose(t.id)} disabled={busy} className={`tool-card ${selected === t.id ? 'selected' : ''}`} aria-pressed={selected === t.id}><span className="tool-icon"><Icon size={21}/></span><strong>{t.name}</strong><small>{t.short}</small>{selected === t.id && <span className="tool-check"><Check size={12}/></span>}</button>;})}</div>
          <div className="editor-grid">
            <section className="panel input-panel" aria-labelledby="input-heading"><div className="panel-heading"><div><span className="step-label">ИСХОДНЫЙ МАТЕРИАЛ</span><h2 id="input-heading">{tool.title}</h2></div><span className="mini-icon"><FileText size={20}/></span></div><p className="panel-description">{tool.description}</p>
              <form onSubmit={generate} noValidate>
                <div className="field-heading"><label htmlFor="source">{tool.label}</label><button type="button" className="text-button" disabled={busy} onClick={()=>{setText(exampleText);setError('');}}><Sparkles size={13}/>Вставить пример</button></div>
                <div className="textarea-wrap"><textarea id="source" value={text} onChange={e=>setText(e.target.value)} minLength={40} maxLength={12000} disabled={busy} placeholder="Расскажите, что произошло. Добавьте факты, детали и контекст — из них начнётся ваша история…" aria-describedby="source-help" required/><div className="textarea-footer"><span id="source-help">От 40 до 12 000 символов</span><span className={text.length > 12000 ? 'invalid' : ''}>{text.length.toLocaleString('ru-RU')} / 12 000</span></div></div>
                <div className="settings-row"><div className="field"><label htmlFor="style">Стиль подачи</label><select id="style" value={style} onChange={e=>setStyle(e.target.value as typeof style)} disabled={busy}>{styles.map(s=><option key={s}>{s}</option>)}</select></div><div className="field"><label htmlFor="audience">Для кого пишем</label><input id="audience" value={audience} maxLength={120} onChange={e=>setAudience(e.target.value)} disabled={busy} placeholder="Например, студенты"/></div></div>
                {error && <div className="error" role="alert"><Info size={17}/><span>{error}</span></div>}
                <button type="submit" className="generate-button" disabled={busy || !status?.ready}>{busy ? <LoaderCircle className="spin" size={19}/> : <Sparkles size={19}/>}<span>{busy ? 'Редактор ИИ работает…' : tool.action}</span><span className="button-detail">AI</span></button>
                {busy && <button className="text-button cancel" type="button" onClick={()=>controller.current?.abort()}>Остановить ожидание</button>}
                <div className="generation-note"><ShieldCheck size={14}/><span>{status?.ready ? 'Ключ защищён на сервере · до 12 000 символов за запрос' : status ? 'AI API ещё не подключён · доступен пример' : 'Проверяем подключение к AI API…'}</span></div>
              </form>
            </section>
            <section className={`panel result-panel ${busy ? 'loading' : ''}`} aria-labelledby="result-heading" aria-busy={busy}><div className="result-toolbar"><div><span className="result-dot"/><h2 id="result-heading">Результат</h2>{result && <span className={`result-type ${result.demo ? 'demo' : ''}`}>{result.demo ? 'Пример' : result.cached ? 'Из кэша' : 'AI'}</span>}</div><div className="result-actions"><button className="icon-button" onClick={copy} disabled={!result || busy} aria-label="Скопировать результат" title="Скопировать">{copied ? <CheckCheck size={18}/> : <Copy size={18}/>}</button><button className="pdf-button" onClick={()=>result && pdf(result)} disabled={!result || busy || pdfBusy}>{pdfBusy ? <LoaderCircle size={16} className="spin"/> : <Download size={16}/>}PDF</button></div></div>
              <div className="result-body" aria-live="polite">{busy ? <div className="result-placeholder"><span className="result-orb"><LoaderCircle size={34} className="spin"/></span><h3>Собираем вашу историю</h3><p>ИИ работает с исходным материалом.<br/>Обычно это занимает несколько секунд.</p><div className="skeleton"/><div className="skeleton short"/></div> : result ? <><div className="result-meta"><span>{result.demo ? 'ГОТОВЫЙ УЧЕБНЫЙ ОБРАЗЕЦ' : 'МАТЕРИАЛ СОЗДАН'} · {new Date(result.createdAt).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}</span><span>{result.result.split(/\s+/).length} слов</span></div>{result.demo && <div className="demo-banner">Это заранее подготовленный пример для новости о медиалаборатории, а не ответ нейросети.</div>}<FormattedText text={result.result}/></> : <div className="result-placeholder"><div className="empty-art"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="art-paper"><span/><span/><span/><Sparkles size={28}/></div><span className="art-spark">✦</span></div><h3>Здесь начнётся ваша история</h3><p>Добавьте исходный текст и выберите настройки.<br/>{tool.hint}</p><button className="sample-button" onClick={demo} disabled={busy}><Sparkles size={15}/>Посмотреть пример</button></div>}</div>
              <div className="result-bottom"><Info size={15}/><span>ИИ помогает с текстом. Факты проверяет редактор.</span></div>
            </section>
          </div>
          <div className="editor-tip"><span className="tip-icon"><BookOpen size={20}/></span><div><strong>Хороший материал начинается с хорошего исходника</strong><p>Добавьте имена, даты и детали. Чем точнее контекст, тем полезнее результат.</p></div><button className="text-button" onClick={()=>setView('guide')}>Советы редактора<ChevronRight size={15}/></button></div>
        </>}
        {view === 'history' && <><div className="page-heading"><div><div className="eyebrow">ВАША БИБЛИОТЕКА</div><h1>Истории <em>сохраняются.</em></h1><p>Последние 50 материалов в этом браузере. Доступны только на этом устройстве.</p></div></div><div className="history-controls"><div className="search-field"><Search size={18}/><input aria-label="Поиск по истории" placeholder="Найти материал…" value={query} onChange={e=>setQuery(e.target.value)}/></div><select aria-label="Фильтр по инструменту" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Все инструменты</option>{tools.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></div><div className="history-list">{visible.length ? visible.map(item=><article className="history-card" key={item.id}><div><span className="history-tool">{tools.find(t=>t.id===item.tool)?.name}{item.demo ? ' · Пример' : ' · AI'}</span><h2>{item.text.slice(0,100)}{item.text.length > 100 ? '…' : ''}</h2><p>{item.result.slice(0,150)}…</p><small>{new Date(item.createdAt).toLocaleString('ru-RU')}</small></div><div className="history-actions"><button className="sample-button" onClick={()=>restore(item)}>Открыть</button><button className="icon-button" onClick={()=>pdf(item)} disabled={pdfBusy} aria-label="Скачать материал в PDF"><Download size={18}/></button><button className="icon-button" aria-label="Удалить материал" onClick={()=>persist(items.filter(i=>i.id!==item.id))}><Trash2 size={18}/></button></div></article>) : <div className="panel history-empty"><History size={35}/><h2>{items.length ? 'Ничего не найдено' : 'Здесь будут ваши материалы'}</h2><p>{items.length ? 'Попробуйте изменить запрос или фильтр.' : 'Создайте первый материал или посмотрите учебный пример.'}</p><button className="sample-button" onClick={()=>setView('editor')}>В редакцию</button></div>}</div></>}
        {view === 'guide' && <><div className="page-heading"><div><div className="eyebrow">НЕБОЛЬШОЕ РУКОВОДСТВО</div><h1>Ваша первая <em>редакция.</em></h1><p>Пять инструментов, один принцип: автором остаётесь вы.</p></div></div><div className="guide-grid">{tools.map(t=>{const Icon=icons[t.icon]; return <article className="panel guide-card" key={t.id}><Icon size={24}/><h2>{t.name}</h2><p>{t.description}</p><p>{t.hint}</p><button className="text-button" onClick={()=>choose(t.id)}>Открыть инструмент<ChevronRight size={16}/></button></article>;})}<article className="panel guide-card"><ShieldCheck size={24}/><h2>Редакторская ответственность</h2><p>Нейросеть может ошибаться. Проверяйте факты и цитаты по первоисточникам. Не отправляйте конфиденциальные материалы и персональные данные без разрешения.</p><p>Исходный текст отправляется провайдеру ИИ. История хранится в браузере; кэш ответов — до часа на сервере. Обработка текстов регулируется политикой данных Groq.</p><p>PDF доступен из результата и истории. Кириллица сохраняется как текст, длинные материалы разбиваются на страницы.</p></article></div><div className="notice"><Info size={20}/><span>{status?.message || 'Проверяем доступность API…'} Демо использует заранее подготовленные образцы и не обращается к ИИ.</span></div></>}
        <footer className="footer"><span><Layers3 size={15}/>MediaLab AI<span className="footer-divider">/</span>Создано для тех, кто рассказывает истории</span><span>Учебный проект · Вариант 5</span></footer>
      </div>
    </main>
  </div>;
}
