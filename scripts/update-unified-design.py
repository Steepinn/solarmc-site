from pathlib import Path
p=Path('src/components/application-form.tsx');s=p.read_text(encoding='utf-8-sig')
s=s.replace('useEffect, useState','useEffect, useRef, useState')
s=s.replace('  const router = useRouter();','''  const router = useRouter();
  const [step, setStep] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const stepTitles = ["Знакомство", "Твоя история", "Перед входом"];
  function nextStep() {
    const fields = formRef.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("fieldset:not([disabled]) input, fieldset:not([disabled]) textarea");
    if (fields) for (const field of fields) if (!field.reportValidity()) return;
    setError("");
    setStep(current => Math.min(2, current + 1));
  }
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>("fieldset:not([disabled]) legend")?.focus();
  }, [step]);''')
s=s.replace('    e.preventDefault();','    e.preventDefault();\n    if (loading) return;\n    if (step < 2) { nextStep(); return; }')
s=s.replace('    const res = await fetch("/api/applications", {','    try {\n    const res = await fetch("/api/applications", {')
s=s.replace('    router.refresh();','''    router.refresh();
    } catch {
      setError("Не удалось связаться с сервером. Ответы сохранены в форме — попробуй отправить ещё раз.");
    } finally {
      setLoading(false);
    }''')
s=s.replace('<form onSubmit={submit} className="space-y-5">','''<form ref={formRef} onSubmit={submit} className="solar-application-form space-y-5" aria-busy={loading}>
      <ol className="application-progress" aria-label="Этапы заявки">{stepTitles.map((title, index) => <li key={title} aria-current={index === step ? "step" : undefined} data-complete={index < step}><span>{index < step ? "✓" : `0${index + 1}`}</span><strong>{title}</strong></li>)}</ol>
      <p className="application-step-caption" role="status">Шаг {step + 1} из 3 · {stepTitles[step]}</p>''')
s=s.replace('''После отправки в Discord появится канал{" "}
          <strong className="text-foreground">заявка-N</strong> с кнопками одобрения (как у
          SOLARBOT). Переписка с модераторами —{" "}''','''Заполни анкету, чтобы мы могли познакомиться. После отправки следи за статусом и общайся с модераторами{" "}''')
s=s.replace('''      <div className="grid gap-4 sm:grid-cols-2">''','''      <fieldset disabled={step !== 0 || loading} hidden={step !== 0} className="application-fieldset space-y-5"><legend tabIndex={-1}>Давай познакомимся</legend><p className="application-help">Начнём с самого простого: как тебя зовут и как найти тебя в игре.</p>
      <div className="grid gap-4 sm:grid-cols-2">''',1)
s=s.replace('''      {[
        { key: "hobby"''','''      </fieldset>
      <fieldset disabled={step !== 1 || loading} hidden={step !== 1} className="application-fieldset space-y-5"><legend tabIndex={-1}>Теперь — твоя история</legend><p className="application-help">Расскажи своими словами. Нам интересно, какой ты игрок и что хочешь создать.</p>
      {[
        { key: "hobby"''',1)
needle='''      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { key: "rulesRead"'''
s=s.replace(needle,'''      </fieldset>
      <fieldset disabled={step !== 2 || loading} hidden={step !== 2} className="application-fieldset space-y-5"><legend tabIndex={-1}>Всё готово к знакомству?</legend><p className="application-help">Осталось рассказать о своём ритме игры и подтвердить правила.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { key: "rulesRead"''')
s=s.replace('''      {error === "__not_in_guild__" ? (''','''      </fieldset>
      <div role="alert" aria-live="polite">
      {error === "__not_in_guild__" ? (''')
s=s.replace('''      <button type="submit" disabled={loading} className="btn-primary w-full text-base">
        {loading ? "Отправка..." : "Подать заявку"}
      </button>''','''      </div>
      <div className="application-form-actions">
        {step > 0 && <button type="button" disabled={loading} onClick={() => { setStep(step - 1); setError(""); }} className="application-back">← Назад</button>}
        {step < 2 ? <button key="next" type="button" onClick={nextStep} className="btn-primary">Продолжить →</button> : <button key="submit" type="submit" disabled={loading} className="btn-primary">{loading ? "Отправляем заявку…" : "Отправить заявку ↗"}</button>}
      </div>
      <p className="application-help">Ответы сохраняются при переходе между шагами, пока открыта эта страница.</p>''')
p.write_text(s,encoding='utf-8')
p=Path('src/components/site-header.tsx');s=p.read_text(encoding='utf-8-sig');s=s.replace('src="/brand-face.png"','src="/logo.png"').replace('width={40}\n            height={40}','width={661}\n            height={168}').replace('className="brand-face size-10"','className="solar-shared-logo"');s=s.replace('          <span className="solar-header-wordmark">solar<span className="text-solar-gold">.</span></span>','');s=s.replace('{ href: "/shop", label: "Магазин" }','{ href: "/applications", label: "Заявки" }, { href: "/shop", label: "Магазин" }');p.write_text(s,encoding='utf-8')
p=Path('src/components/site-footer.tsx');s=p.read_text(encoding='utf-8-sig');s=s.replace('width={36} height={36}', 'width={661} height={168} className="solar-shared-logo"');s=s.replace('              <span className="font-display font-bold tracking-tight">SOLAR</span>\n','');p.write_text(s,encoding='utf-8')
p=Path('src/app/(site)/applications/page.tsx');s=p.read_text(encoding='utf-8-sig');s=s.replace('description="Подай заявку на whitelist SolarMC. Модерация в Discord с кнопками одобрения, переписка — на сайте."','description="Давай познакомимся. Расскажи о себе, получи проходку и начни свою историю в мире Solar."\n      className="solar-applications-page"');s=s.replace('''      {sent ? (''','''      <div className="application-journey"><div><span>01</span><strong>Знакомство</strong><p>Войди через Discord и заполни анкету.</p></div><div><span>02</span><strong>Рассмотрение</strong><p>Следи за статусом и отвечай в чате заявки.</p></div><div><span>03</span><strong>Добро пожаловать</strong><p>После одобрения скачай лаунчер и заходи.</p></div></div>
      {sent ? (''');s=s.replace('<h2 className="text-xl font-semibold">Подать заявку</h2>','<h2 className="text-xl font-semibold">Твоё место в Solar</h2>');s=s.replace('''        <aside className="order-2 space-y-4">''','''        <aside className="order-2 space-y-4">
          <ContentCard><p className="application-aside-kicker">ПЕРЕД ОТПРАВКОЙ</p><h3 className="text-lg font-bold">Будь собой.</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Здесь нет идеальных ответов. Расскажи о своих интересах и планах — так нам будет проще познакомиться.</p><Link href="/docs/informaciya/rules" className="mt-4 inline-block text-sm text-solar-gold">Прочитать правила ↗</Link></ContentCard>''');p.write_text(s,encoding='utf-8')
p=Path('src/app/layout.tsx');s=p.read_text(encoding='utf-8-sig').replace('import "./solar-v2.css";','import "./solar-v2.css";\nimport "./solar-unified.css";');p.write_text(s,encoding='utf-8')
