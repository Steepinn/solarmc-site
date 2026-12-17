import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Compass, Download, Map, MessageCircle, ShieldCheck, Sparkles, Sun, Swords, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";

const adventures = [
  { icon: Swords, label: "ВЫЗОВ", title: "За поворотом — приключение.", text: "Данжи, боссы и редкие артефакты. Собери команду и проверь, на что вы способны.", href: "/docs/mods/dungeons-pve", image: "/gallery/screenshot-3.png", action: "Исследовать механики" },
  { icon: Users, label: "СООБЩЕСТВО", title: "Твои люди. Ваш общий мир.", text: "Строй город, открывай своё дело или собирай друзей у костра. Здесь есть место твоим идеям.", href: "/cities", image: "/gallery/screenshot-7.png", action: "Познакомиться с городами" },
  { icon: Sparkles, label: "СВОБОДА", title: "Играй в своём ритме.", text: "Прокачивай навыки, обустраивай дом, рыбачь и открывай новые рецепты. Выбирай, каким будет твой день.", href: "/docs/mods/levelz", image: "/gallery/solar-flight.jpg", action: "Найти своё занятие" },
];
export function HeroSection() {
  return <section className="sunrise-hero" aria-labelledby="home-title">
    <div className="sunrise-hero-art"><Image src="/gallery/solar-flight.jpg" alt="Игрок SolarMC летит навстречу солнцу над миром Minecraft" fill priority sizes="100vw" className="solar-hero-image" /></div>
    <div className="sunrise-hero-inner">
      <div className="sunrise-season"><Sun size={15} /> ТРЕТИЙ СЕЗОН <span /> MINECRAFT 1.21.1</div>
      <h1 id="home-title">Твоя история.<br />Твоё <span>солнце.</span></h1>
      <p>Мир, в который хочется возвращаться.<br />Выживание, открытия и люди, с которыми<br className="sunrise-desktop-break" /> даже обычный вечер станет приключением.</p>
      <div className="sunrise-actions"><Link href="/applications" className="sunrise-button">Стать частью Solar <ArrowUpRight size={20} /></Link><Link href="/launcher" className="sunrise-button sunrise-button-ghost"><Download size={18} /> Скачать лаунчер</Link></div>
      <div className="sunrise-hero-proof"><ShieldCheck size={16} /> Вход по заявке <span>·</span> Играем вместе, строим надолго</div>
    </div>
    <div className="sunrise-photo-label"><span /> МОМЕНТЫ ИЗ НАШЕГО МИРА <small>SOLAR / SEASON 03</small></div>
    <a href="#discover" className="sunrise-scroll" aria-label="Открыть возможности сервера"><ArrowDown size={18} /></a>
  </section>;
}
export function LinksSection() {
  return <div className="sunrise-home">
    <div className="sunrise-world-strip"><span><Sun size={20} /> Один мир. Много историй.</span><span>ВЫЖИВАНИЕ</span><i /><span>ГОРОДА</span><i /><span>PVE И ДАНЖИ</span><i /><span>СВОЁ СООБЩЕСТВО</span><Link href="/status">Статус сервера <ArrowUpRight size={15} /></Link></div>
    <section id="discover" className="sunrise-section">
      <div className="sunrise-section-head"><div><p className="sunrise-kicker">01 / ТВОЙ МИР ВОЗМОЖНОСТЕЙ</p><h2>Больше, чем просто<br />ещё одно выживание.</h2></div><p>Не нужно выбирать один путь.<br />На Solar у каждого свой повод зайти в игру.</p></div>
      <div className="sunrise-adventures">{adventures.map(({ icon: Icon, ...item }) => <Link href={item.href} className="sunrise-adventure solar-feature-card" key={item.label}><div className="sunrise-adventure-image"><Image src={item.image} alt={item.title} fill sizes="(max-width: 760px) 100vw, 33vw" /><span><Icon size={14} />{item.label}</span><div className="sunrise-round-arrow"><ArrowUpRight size={20} /></div></div><div className="sunrise-adventure-copy"><h3>{item.title}</h3><p>{item.text}</p><span className="sunrise-text-link">{item.action} <ArrowRight size={16} /></span></div></Link>)}</div>
    </section>
    <section className="sunrise-start sunrise-section" aria-labelledby="start-title"><div className="sunrise-start-intro"><p className="sunrise-kicker">02 / ДО ВСТРЕЧИ В ИГРЕ</p><h2 id="start-title">Твоё место<br />уже ждёт тебя.</h2><p>От первой заявки до первого дома.<br />Начать проще, чем кажется.</p><Link href="/docs/guides/how-to-start" className="sunrise-text-link">Подробный гайд <ArrowUpRight size={17} /></Link><Sun className="sunrise-start-sun" size={160} strokeWidth={0.8} aria-hidden="true" /></div><ol className="sunrise-steps"><li><span>01</span><div><h3>Знакомство с миром</h3><p>Прочитай правила — они помогают сохранить атмосферу, ради которой мы здесь.</p><Link href="/docs/informaciya/rules">Правила проекта <ArrowUpRight size={15} /></Link></div><BookOpen size={22} /></li><li><span>02</span><div><h3>Пара слов о себе</h3><p>Оставь заявку на проходку. После одобрения тебе откроется доступ на сервер.</p><Link href="/applications">Подать заявку <ArrowUpRight size={15} /></Link></div><MessageCircle size={22} /></li><li><span>03</span><div><h3>Следующая остановка — Solar</h3><p>Установи лаунчер и следуй инструкции по подключению. Увидимся на спавне!</p><Link href="/launcher">Скачать лаунчер <ArrowUpRight size={15} /></Link></div><Compass size={22} /></li></ol></section>
    <section className="sunrise-section sunrise-world"><div className="sunrise-world-image"><Image src="/gallery/screenshot-1.png" alt="Северное сияние над океаном SolarMC" fill sizes="(max-width: 760px) 100vw, 55vw" /><span>МИР SOLAR ГЛАЗАМИ ИГРОКОВ</span></div><div className="sunrise-world-copy"><p className="sunrise-kicker">03 / МЕСТО ДЛЯ ТВОЕЙ ИСТОРИИ</p><h2>Где будет<br />твой первый дом?</h2><p>У тихого берега, среди гор или по соседству с друзьями. Открой карту, познакомься с городами и найди свой уголок мира.</p><Link href="/map" className="sunrise-button"><Map size={18} /> Открыть карту <ArrowUpRight size={18} /></Link></div></section>
    <section className="sunrise-section sunrise-faq"><div><p className="sunrise-kicker">ПЕРЕД ПЕРВЫМ ВХОДОМ</p><h2>Остались вопросы?</h2><Link href="/support" className="sunrise-text-link">Мы на связи <ArrowUpRight size={17} /></Link></div><div className="sunrise-faq-list"><details><summary>Как попасть на сервер?</summary><p>Ознакомься с правилами и заполни <Link href="/applications">заявку на проходку</Link>. После одобрения установи лаунчер и подключайся по инструкции.</p></details><details><summary>Какая версия Minecraft нужна?</summary><p>SolarMC работает на Minecraft 1.21.1. <Link href="/launcher">Наш лаунчер</Link> поможет установить нужную сборку.</p></details><details><summary>Где узнать о модах и механиках?</summary><p>Открой <Link href="/docs/informaciya/home">вики проекта</Link>: там собраны правила, гайды, моды и ответы на частые вопросы.</p></details><details><summary>Можно прийти вместе с друзьями?</summary><p>Конечно. Каждый игрок подаёт свою заявку. После одобрения вы сможете вместе исследовать мир, строить и создавать свой город.</p></details></div></section>
    <section className="sunrise-community"><Sun size={44} strokeWidth={1.3} /><p className="sunrise-kicker">СОЛНЦЕ ТЕПЛЕЕ, КОГДА МЫ ВМЕСТЕ</p><h2>Сначала «привет».<br />Потом — целая история.</h2><p>Новости, знакомства и планы на следующий вечер.<br />Наш мир продолжается и за пределами игры.</p><Link href={siteConfig.links.discord} target="_blank" rel="noopener noreferrer" className="sunrise-button">Заглянуть в Discord <ArrowUpRight size={19} /></Link><Link href={siteConfig.links.telegram} target="_blank" rel="noopener noreferrer" className="sunrise-community-telegram">Читать новости в Telegram <ArrowUpRight size={14} /></Link><span className="sunrise-community-word" aria-hidden="true">solar.</span></section>
  </div>;
}
export function HomePage() { return <><HeroSection /><LinksSection /></>; }
