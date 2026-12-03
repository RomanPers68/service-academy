// ui/search.jsx
// Глобальный поиск: уроки текущей роли + глоссарий + меню ресторана + справочник.
// Кейс: гость спросил про глютен — сотрудник вбивает слово и за 5 секунд видит
// и определение, и блюда с этим аллергеном, и урок с протоколом.
// v139 (Доп. 454): «О нас» — своя сеть и заведение находятся уроками раздела «Наш ресторан» (они в modules), а концепция
// соседей по сети (гость спросил «А что за «Причал»?») — группой «Соседи по сети», касание открывает «О нас».
// v128 (Доп. 441), владелец: «Как ещё проще и удобнее мы можем сделать?» — «Да, давай». Поиск находит всю «Барную карту»:
// коктейли, вина и крепкое; касание открывает карточку там же, в «Барной карте» (onCocktail, onDrink).

import { bigText } from "../lib/textsize.js";   // v237 (Доп. 563): размер текста — отдельно от темы (lib/textsize.js)
import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import React from "react";
import { GLOSSARY } from "../data/glossary";
import { REFERENCE_COURSE, REFERENCE_WINE_COURSE, REFERENCE_COFFEE_COURSE, REFERENCE_BAR_COURSE, REFERENCE_APP_COURSE } from "../data/reference";
import { onActivate, vibrate } from "../lib/utils";
import { SEARCH_ATTRS } from "../lib/search-field";   // v173 (Доп. 498): строка поиска без автозамены, клавиша «Найти»
import { UI_SVG, GAME_SVG } from "./icons";
import { menuDishesFromStorage, sharedOf, barCocktails } from "../lib/menu-dishes";   // v71: меню команды и коктейли карты бара
import { allergenLabel } from "../lib/deck-extras";
import { GLASS_RU } from "../lib/bar-lab";
import { labelStyle } from "./tokens";
import { WINE, SPIRIT } from "../lib/drinks";
import { titleParts } from "../lib/bar-view";
import { conceptSearchItems } from "../lib/concept";   // v139 (Доп. 454): «О нас» — концепция соседей по сети

const norm = (s) => (s || "").toLowerCase().replace(/ё/g, "е");

// Фрагмент текста вокруг найденного слова — чтобы было видно контекст
const snippet = (content, q) => {
  const plain = (content || "").replace(/\[(?:img|photo):[^\]]*\]/g, "").replace(/[*#•☑]/g, "").replace(/\s+/g, " ").trim();   // v167: и строки своих фото
  const i = norm(plain).indexOf(q);
  if (i < 0) return plain.slice(0, 90) + (plain.length > 90 ? "…" : "");
  const start = Math.max(0, i - 40);
  const end = Math.min(plain.length, i + q.length + 70);
  return (start > 0 ? "…" : "") + plain.slice(start, end) + (end < plain.length ? "…" : "");
};

// Меню ресторана — то же, что в «Колоде меню»: свои, меню команды с сервера (кэш), примеры — пока своего меню нет.
// v71: раньше здесь были только примеры и «свои» — опубликованное командой меню поиск не находил.
const dishesFor = (restaurant) => menuDishesFromStorage(restaurant);

const REF_COURSES = [REFERENCE_COURSE, REFERENCE_WINE_COURSE, REFERENCE_COFFEE_COURSE, REFERENCE_BAR_COURSE, REFERENCE_APP_COURSE];
import { mergeRefBook } from "../lib/ref-book";   // v167 (Доп. 492): поиск видит справочник с правками владельца
import { useRefBook } from "./use-ref-book";

export function SearchScreen({ T, a11y, role, modules = [], profile, onOpen, onReferenceLesson, onBack, scopeText, onCocktail, onDish, onDrink, concept = null, onAbout = null }) {
  const [q, setQ] = React.useState("");
  // Недавние запросы: три последних чипами, пишутся с паузой 1.2с
  const [recent, setRecent] = React.useState(() => {
    try { return JSON.parse(localStorage.getItem("sa_recent_q") || "[]"); } catch (e) { return []; }
  });
  React.useEffect(() => {
    if (!q || q.trim().length < 3) return;
    const t = setTimeout(() => {
      setRecent(prev => {
        const nx = [q.trim(), ...prev.filter(x => x !== q.trim())].slice(0, 3);
        try { localStorage.setItem("sa_recent_q", JSON.stringify(nx)); } catch (e) {}
        return nx;
      });
    }, 1200);
    return () => clearTimeout(t);
  }, [q]);
  const [openKey, setOpenKey] = React.useState(null);
  const gold = a11y ? pcolor("#7A5D2A") : pcolor("#C8A96E");
  const red = a11y ? "#A33A2A" : "#E07878";
  const textColor = a11y ? "#2e211a" : "#F5EFE2";
  // v73 (Доп. 386): подписи разделов — курсивом обычными буквами (T.secTitle — моноширинный капс); цветные полоски
  // слева у результатов убраны: смысл красной (найдено по аллергену) виден в строке «Содержит:», цвет модуля — в подписи.
  const secT = { ...T.secTitle, ...labelStyle(bigText() ? 15 : 13) };
  const query = norm(q.trim());

  const dishes = React.useMemo(() => dishesFor(profile?.restaurant), [profile?.restaurant]);
  const cocktails = React.useMemo(() => barCocktails(sharedOf(profile?.restaurant || "")), [profile?.restaurant]);
  // v128: вина и крепкое карты команды (без архива)
  const drinks = React.useMemo(() => { const sh = sharedOf(profile?.restaurant || ""); return [WINE, SPIRIT].map((K) => [K, K.records(sh).filter((w) => !w.archived)]); }, [profile?.restaurant]);

  // v167 (Доп. 492): главы справочника — с правками владельца, без скрытого
  const refBook = useRefBook();
  const refCourses = React.useMemo(() => mergeRefBook(REF_COURSES, refBook.items), [refBook.items]);
  const results = React.useMemo(() => {
    if (query.length < 2) return { terms: [], lessons: [], menu: [], ref: [], bar: [], drink: [], about: [] };
    const terms = GLOSSARY.filter(g => norm(g.term).includes(query) || norm(g.def).includes(query)).slice(0, 8);

    const menu = dishes.filter(d => {
      const hay = norm([d.name, d.cat, d.desc, (d.ingredients || []).join(" "), (d.allergens || []).join(" "), d.note, d.pairing].join(" "));
      return hay.includes(query);
    }).slice(0, 8).map(d => ({ d, byAllergen: (d.allergens || []).some(a => norm(a).includes(query) || norm(allergenLabel(a)).includes(query)) }));

    // v71: коктейли карты бара — по названию и составу (раньше на «негрони» находился только бокал «Рокс»)
    const bar = cocktails.filter(c => c && c.name && (norm(c.name).includes(query) || (c.ing || []).some(i => norm(i[0]).includes(query))))
      .sort((a, b) => (norm(b.name).includes(query) ? 1 : 0) - (norm(a.name).includes(query) ? 1 : 0)).slice(0, 6);
    // v128: вина и крепкое — по названию, производителю, стране, сорту, нотам; найденные по названию — первыми
    const drink = drinks.flatMap(([K, list]) => K.find(list, q.trim()).map((w) => ({ K, w })))
      .sort((a, b) => (norm(b.w.name).includes(query) ? 1 : 0) - (norm(a.w.name).includes(query) ? 1 : 0)).slice(0, 8);

    const ref = [];
    for (const course of refCourses) {
      const isLeader = !!(profile && (profile.is_admin || ["manager", "senior"].includes(profile.position)));
      for (const l of (course.lessons || [])) {
        if (l.type !== "lesson") continue;
        if (l.leaderOnly && !isLeader) continue;   // глава руководителей — только им
        const inTitle = norm(l.title).includes(query);
        if (inTitle || norm(l.content || "").includes(query)) {
          ref.push({ course, l, inTitle });
          if (ref.length >= 6) break;
        }
      }
      if (ref.length >= 6) break;
    }
    ref.sort((a, b) => (b.inTitle ? 1 : 0) - (a.inTitle ? 1 : 0));

    const lessons = [];
    outer:
    for (const m of modules) {
      for (const l of (m.lessons || [])) {
        if (l.type !== "lesson") continue;
        const inTitle = norm(l.title).includes(query);
        const inBody = !inTitle && norm(l.content || "").includes(query);
        if (inTitle || inBody) {
          lessons.push({ m, l, inTitle });
          if (lessons.length >= 20) break outer;
        }
      }
    }
    lessons.sort((a, b) => (b.inTitle ? 1 : 0) - (a.inTitle ? 1 : 0));
    // v139: концепция соседей по сети (своё — уже в уроках раздела «Наш ресторан»)
    const own = new Set(["Вся сеть", concept && concept.venue ? concept.venue.name : ""]);
    const about = conceptSearchItems(concept, role && role.id).filter((it) => !own.has(it.where) && norm(it.title + " " + it.text + " " + it.where).includes(query)).slice(0, 6);
    return { terms, lessons, menu, ref, bar, drink, about };
  }, [query, modules, dishes, cocktails, drinks, concept, refCourses]);   // eslint-disable-line react-hooks/exhaustive-deps

  const nothing = query.length >= 2 && !results.terms.length && !results.lessons.length && !results.menu.length && !results.ref.length && !results.bar.length && !results.drink.length && !results.about.length;
  const toggle = (key) => { vibrate("light"); setOpenKey(openKey === key ? null : key); };

  return (
    <div style={T.screen} className="sa-screen">
      <div style={T.lessHead}>
        <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={onBack}>‹</button>
        <div style={T.lessHeadTitle}>Поиск</div>
      </div>
      <div style={{ padding: "10px 16px 6px" }}>
        <input
          autoFocus
          data-lens-field=""
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpenKey(null); }}
          placeholder="Блюдо, аллерген, вино, коктейль…"
          style={{ width: "100%", boxSizing: "border-box", padding: "13px 15px", borderRadius: 14, border: `1px solid ${gold}88`, borderTop: `1px solid ${gold}55`, background: a11y ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.25)", boxShadow: "0 2px 6px rgba(0,0,0,0.12) inset", color: textColor, fontSize: 16, outline: "none" }}
          {...SEARCH_ATTRS}
        />
        {!q && recent.length > 0 && (
          <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:8 }}>
            {recent.map(t => (
              <span key={t} onClick={() => setQ(t)}
                style={{ fontSize:11, color:pcolor("#C8A96E"), padding:"5px 11px", borderRadius:999, cursor:"pointer",
                  background:pcolor("rgba(200,169,110,0.08)"), border:pcss("1px solid rgba(200,169,110,0.3)"),
                  WebkitTapHighlightColor:"transparent" }}>{t}</span>
            ))}
          </div>
        )}
      </div>

      {query.length < 2 && (
        <div style={{ textAlign: "center", padding: "44px 24px" }}>
          <div style={{ marginBottom: 12, display: "inline-flex", opacity: 0.8 }}>{GAME_SVG.search(gold, 34)}</div>
          <div style={{ fontSize: 14, lineHeight: 1.6, color: T.para?.color }}>{scopeText || "Введи минимум 2 буквы. Ищу в меню (и по аллергену), в барной карте, глоссарии, справочнике и уроках твоей роли."}</div>
        </div>
      )}

      {nothing && (
        <div style={{ textAlign: "center", padding: "44px 24px" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 12, color: T.modSub?.color || pcolor("#9A865F") }}>{GAME_SVG.search("currentColor", 34)}</div>
          <div style={{ fontSize: 14, color: T.para?.color }}>Ничего не нашлось. Попробуй другое слово или его часть.</div>
        </div>
      )}

      {/* ── Меню — первым: в смене чаще всего ищут блюдо или аллерген ── */}
      {results.menu.length > 0 && <div style={secT}>Меню{results.menu.some(x => x.byAllergen) ? " · найдено по аллергену" : ""}</div>}
      <div style={{ padding: "0 14px" }}>
        {results.menu.map(({ d, byAllergen }) => {
          const key = "dish:" + (d.id || d.name);
          const open = openKey === key;
          return (
            <div key={key} className="sa-card"
              style={{ ...T.modCard, margin: "0 0 10px", flexDirection: "column", alignItems: "stretch", cursor: "pointer" }}
              onClick={() => toggle(key)} {...onActivate(() => toggle(key))}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={T.modTitle}>{d.name}</div>
                  <div style={{ ...T.modSub, whiteSpace: "normal" }}>{d.cat || "Блюдо"}{d.stop ? " · в стопе" : ""}</div>
                  {(d.allergens || []).length > 0 && <div data-dish-allergens style={{ fontSize: 12, lineHeight: 1.45, marginTop: 3, color: byAllergen ? red : T.modSub.color, whiteSpace: "normal" }}>
                    {byAllergen ? "Содержит: " : "Аллергены: "}{(d.allergens || []).map(a => allergenLabel(a)).join(", ")}</div>}
                </div>
                <div style={T.modArrow}>{open ? "˅" : "›"}</div>
              </div>
              {open && (
                <div style={{ marginTop: 8, paddingLeft: 10, borderLeft: `2px solid ${byAllergen ? red : gold}` }}>
                  {d.desc && <div style={{ fontSize: 12.5, color: T.para?.color, lineHeight: 1.55, marginBottom: 8, whiteSpace: "normal" }}>{d.desc}</div>}
                  {(d.ingredients || []).length > 0 && (
                    <div style={{ fontSize: 12.5, color: T.para?.color, lineHeight: 1.5, marginBottom: 8, whiteSpace: "normal" }}>
                      <span style={{ color: gold, fontWeight: "bold" }}>Состав: </span>{d.ingredients.join(", ")}
                    </div>
                  )}
                  {(d.allergens || []).length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 8 }}>
                      {(d.allergens || []).map(a => (
                        <span key={a} style={{ fontSize: 11, fontWeight: "bold", color: red, border: `1px solid ${red}66`, background: a11y ? "rgba(160,56,40,0.06)" : "rgba(224,120,120,0.08)", borderRadius: 9, padding: "3px 8px" }}>{a}</span>
                      ))}
                    </div>
                  )}
                  {d.note && <div style={{ fontSize: 12.5, color: T.modSub.color, fontStyle: "italic", lineHeight: 1.5, whiteSpace: "normal" }}>{d.note}</div>}
                  <div style={{ fontSize: 11, color: T.modSub.color, marginTop: 8, whiteSpace: "normal", display: "flex", gap: 6, alignItems: "flex-start" }}><span style={{ flexShrink: 0, marginTop: 2, display: "inline-flex" }}>{UI_SVG.pin(gold, 12)}</span><span style={{ flex: 1 }}>Сомневаешься в аллергенах? Уточни у шефа. База лишь подсказка, работаем по протоколу.</span></div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {results.bar.length + results.drink.length > 0 && <div style={secT}>Барная карта</div>}
      <div style={{ padding: "0 14px" }}>
        {results.bar.map((c) => {
          const go = () => { if (onCocktail) { vibrate("light"); onCocktail(c.id); } };
          const spec = (c.ing || []).slice(0, 4).map(i => i[0] + (i[1] ? " " + i[1] + " " + (i[2] || "мл") : "")).join(" · ");
          return (
            <div key={"ck:" + c.id} data-search-cocktail={c.id} className="sa-card" style={{ ...T.modCard, margin: "0 0 10px", cursor: onCocktail ? "pointer" : "default" }}
              onClick={go} {...onActivate(go)}>
              <div style={{ flex: 1, minWidth: 0, padding: "2px 0" }}>
                <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 2 }}>{[c.method, GLASS_RU[c.glass] || ""].filter(Boolean).join(" · ")}{c.stop ? " · в стопе" : ""}</div>
                <div style={T.modTitle}>{c.name}</div>
                {spec ? <div style={{ ...T.modSub, whiteSpace: "normal", lineHeight: 1.5 }}>{spec}</div> : null}
              </div>
              {onCocktail ? <div style={T.modArrow}>›</div> : null}
            </div>
          );
        })}
        {results.drink.map(({ K, w }) => {
          const go = () => { if (onDrink) { vibrate("light"); onDrink(K.kind, w.id); } };
          const tp = titleParts(K, w), line = K.line(w), price = K.price(w);
          return (
            <div key={"dr:" + w.id} data-search-drink={w.id} data-search-drink-kind={K.kind} className="sa-card" style={{ ...T.modCard, margin: "0 0 10px", cursor: onDrink ? "pointer" : "default", opacity: w.stop ? 0.7 : 1 }}
              onClick={go} {...onActivate(go)}>
              <div style={{ flex: 1, minWidth: 0, padding: "2px 0" }}>
                <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 2 }}>{(K.kind === "wine" ? "Вина" : "Крепкое") + " · " + (K.GROUP[K.groupKey(w)] || K.GROUP.other)}{w.stop ? " · в стопе" : ""}</div>
                <div style={T.modTitle}>{tp.main}</div>
                {tp.orig ? <div style={{ ...T.modSub, fontStyle: "italic", whiteSpace: "normal", lineHeight: 1.4 }}>{tp.orig}</div> : null}
                {line || price ? <div style={{ ...T.modSub, whiteSpace: "normal", lineHeight: 1.5 }}>{[line, price].filter(Boolean).join(" · ")}</div> : null}
              </div>
              {onDrink ? <div style={T.modArrow}>›</div> : null}
            </div>
          );
        })}
      </div>

      {results.terms.length > 0 && <div style={secT}>Глоссарий</div>}
      <div style={{ padding: "0 14px" }}>
        {results.terms.map((g) => {
          const key = "term:" + g.term;
          return (
            <div key={key} className="sa-card"
              style={{ ...T.modCard, margin: "0 0 10px", flexDirection: "column", alignItems: "stretch", cursor: "pointer" }}
              onClick={() => toggle(key)} {...onActivate(() => toggle(key))}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ ...T.modTitle, flex: 1 }}>{g.term}</div>
                <div style={T.modArrow}>{openKey === key ? "˅" : "›"}</div>
              </div>
              {openKey === key && (
                <div style={{ fontSize: 14, color: T.para?.color, whiteSpace: "normal", lineHeight: 1.55, marginTop: 8, paddingLeft: 10, borderLeft: `2px solid ${gold}` }}>{g.def}</div>
              )}
            </div>
          );
        })}
      </div>

      {results.ref.length > 0 && <div style={secT}>Справочник</div>}
      <div style={{ padding: "0 14px" }}>
        {results.ref.map(({ course, l }) => (
          <div key={l.id} className="sa-card"
            style={{ ...T.modCard, margin: "0 0 10px", cursor: onReferenceLesson ? "pointer" : "default" }}
            onClick={() => { if (onReferenceLesson) { vibrate("light"); onReferenceLesson(l.id); } }}
            {...onActivate(() => { if (onReferenceLesson) { vibrate("light"); onReferenceLesson(l.id); } })}>
            <div style={{ flex: 1, minWidth: 0, padding: "2px 0" }}>
              <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 2 }}>{course.title}</div>
              <div style={T.modTitle}>{l.title}</div>
              <div style={{ ...T.modSub, whiteSpace: "normal", lineHeight: 1.5 }}>{snippet(l.content, query)}</div>
            </div>
            <div style={T.modArrow}>›</div>
          </div>
        ))}
      </div>

      {results.about.length > 0 && <div style={secT}>Соседи по сети</div>}
      <div style={{ padding: "0 14px" }}>
        {results.about.map((it) => (
          <div key={"cn" + it.id} className="sa-card" data-search-about={it.id}
            style={{ ...T.modCard, margin: "0 0 10px", cursor: onAbout ? "pointer" : "default" }}
            onClick={() => { if (onAbout) { vibrate("light"); onAbout(); } }}
            {...onActivate(() => { if (onAbout) { vibrate("light"); onAbout(); } })}>
            <div style={{ flex: 1, minWidth: 0, padding: "2px 0" }}>
              <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 2 }}>{it.where}</div>
              <div style={T.modTitle}>{it.title}</div>
              <div style={{ ...T.modSub, whiteSpace: "normal", lineHeight: 1.5 }}>{snippet(it.text, query)}</div>
            </div>
            <div style={T.modArrow}>›</div>
          </div>
        ))}
      </div>

      {results.lessons.length > 0 && <div style={secT}>Уроки</div>}
      <div style={{ padding: "0 14px 20px" }}>
        {results.lessons.map(({ m, l }) => (
          <div key={l.id} className="sa-card"
            style={{ ...T.modCard, margin: "0 0 10px" }}
            onClick={() => { vibrate("light"); onOpen(m, l); }}
            {...onActivate(() => { vibrate("light"); onOpen(m, l); })}>
            <div style={{ flex: 1, minWidth: 0, padding: "2px 0" }}>
              <div style={{ ...labelStyle(13.5), color: m.color, marginBottom: 2 }}>{m.title}</div>
              <div style={T.modTitle}>{l.title}</div>
              <div style={{ ...T.modSub, whiteSpace: "normal", lineHeight: 1.5 }}>{snippet(l.content, query)}</div>
            </div>
            <div style={T.modArrow}>›</div>
          </div>
        ))}
      </div>
    </div>
  );
}
