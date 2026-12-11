/* =========================================================
   Portfolio main.js
   핵심 패턴: 이벤트 → 상태(state) 변경 → 화면(render) 업데이트
   ========================================================= */

// ---------- 설정값 (README에도 명시) ----------
const CONFIG = {
  githubUser: "chonyoonho",
  navScrollY: 60,        // 이 값 이상 스크롤하면 네비게이션 배경 변경
  scrollTopY: 300,       // 이 값 이상 스크롤하면 맨 위로 버튼 표시
  observerThreshold: 0.2, // 요소가 20% 보이면 애니메이션 시작
  storageKey: "theme",
};

// ---------- DOM 선택 ----------
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

const header = $("#header");
const hamburger = $("#hamburger");
const navMenu = $("#nav-menu");
const themeToggle = $("#theme-toggle");
const scrollTopBtn = $("#scroll-top");

// 보안: API에서 온 문자열을 innerHTML에 넣기 전에 이스케이프
const escapeHTML = (str = "") =>
  String(str).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

/* =========================================================
   1) 다크 모드  — 상태: theme ("light" | "dark")
   ========================================================= */
const themeState = {
  theme: "light",
};

// 저장값 → 없으면 시스템 설정(prefers-color-scheme) → 기본 light
const getInitialTheme = () => {
  const saved = localStorage.getItem(CONFIG.storageKey);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const renderTheme = () => {
  const { theme } = themeState;
  document.documentElement.setAttribute("data-theme", theme);
  themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
  themeToggle.setAttribute("aria-label", theme === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환");
};

const setTheme = (theme) => {
  themeState.theme = theme;                       // 상태 변경
  localStorage.setItem(CONFIG.storageKey, theme); // 영구 저장
  renderTheme();                                  // 화면 업데이트
};

themeState.theme = getInitialTheme();
renderTheme();
themeToggle.addEventListener("click", () => setTheme(themeState.theme === "dark" ? "light" : "dark"));

/* =========================================================
   2) 햄버거 메뉴 + 부드러운 스크롤
   ========================================================= */
const setMenu = (open) => {
  navMenu.classList.toggle("active", open);
  hamburger.classList.toggle("active", open);
  hamburger.setAttribute("aria-expanded", String(open));
  hamburger.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
};

hamburger.addEventListener("click", () => setMenu(!navMenu.classList.contains("active")));

// 앵커 클릭 → 부드럽게 이동 (+ 모바일 메뉴 닫기)
$$('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth" });
    setMenu(false);
  });
});

/* =========================================================
   3) 스크롤 이벤트: 네비 배경 / 맨 위로 버튼 / 현재 섹션 표시
   ========================================================= */
const sections = [...$$("main section[id]")];
const navLinks = [...$$(".nav-link")];

const onScroll = () => {
  const { scrollY } = window;
  header.classList.toggle("scrolled", scrollY >= CONFIG.navScrollY);
  scrollTopBtn.classList.toggle("show", scrollY >= CONFIG.scrollTopY);

  // 현재 보고 있는 섹션의 메뉴 강조
  const current = sections.filter(({ offsetTop }) => offsetTop - 120 <= scrollY).pop();
  navLinks.forEach((link) => link.classList.toggle("current", !!current && link.getAttribute("href") === `#${current.id}`));
};
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

scrollTopBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

/* =========================================================
   4) 스크롤 애니메이션 (Intersection Observer)
   ========================================================= */
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.add("visible");
      observer.unobserve(target); // 한 번만 실행
    });
  },
  { threshold: CONFIG.observerThreshold }
);
const observeFadeIns = () => $$(".fade-in:not(.visible)").forEach((el) => observer.observe(el));

/* =========================================================
   5) Skills 목록 렌더링 (배열 → map → HTML)
   ========================================================= */
const skills = [
  { icon: "🤖", name: "AI 도구 활용", desc: "ChatGPT · Claude · Gemini" },
  { icon: "⚙️", name: "업무 자동화", desc: "Zapier · Make · n8n" },
  { icon: "🎬", name: "영상 콘텐츠", desc: "기획 · 촬영 · 편집" },
  { icon: "🌐", name: "HTML / CSS", desc: "시맨틱 · Flex · Grid" },
  { icon: "⚡", name: "JavaScript", desc: "DOM · 이벤트 · 비동기" },
  { icon: "🔗", name: "REST API", desc: "fetch · async/await" },
  { icon: "🧰", name: "Git / GitHub", desc: "버전 관리 · Pages 배포" },
  { icon: "✍️", name: "프롬프트 설계", desc: "업무용 프롬프트 템플릿" },
];

$("#skills-list").innerHTML = skills
  .map(({ icon, name, desc }) => `
    <li class="skill fade-in">
      <span class="skill-icon" aria-hidden="true">${icon}</span>
      <span class="skill-name">${name}</span>
      <span class="skill-desc">${desc}</span>
    </li>`)
  .join("");

/* =========================================================
   6) Projects — GitHub API
   상태: status("idle"|"loading"|"success"|"error"), repos, filter
   ========================================================= */
const projectsState = {
  status: "idle",
  repos: [],
  filter: "All",
  errorMessage: "",
};

const grid = $("#projects-grid");
const statusBox = $("#projects-status");
const filtersBox = $("#filters");

const formatDate = (iso) => new Date(iso).toLocaleDateString("ko-KR", { year: "numeric", month: "short", day: "numeric" });

const cardTemplate = ({ name, description, language, stargazers_count, html_url, updated_at }) => `
  <article class="card fade-in">
    <h3>${escapeHTML(name)}</h3>
    <p>${escapeHTML(description || "설명이 아직 없는 저장소입니다.")}</p>
    <div class="card-meta">
      <span class="lang-tag">${escapeHTML(language || "기타")}</span>
      <span>⭐ ${stargazers_count} · ${formatDate(updated_at)}</span>
    </div>
    <a class="card-link" href="${escapeHTML(html_url)}" target="_blank" rel="noopener noreferrer">GitHub에서 보기 →</a>
  </article>`;

// 상태 → 화면. 이 함수 하나가 Projects 섹션의 모든 UI를 결정한다.
const renderProjects = () => {
  const { status, repos, filter, errorMessage } = projectsState;

  filtersBox.innerHTML = "";
  grid.innerHTML = "";
  statusBox.innerHTML = "";

  if (status === "loading") {
    statusBox.innerHTML = `<div class="spinner" aria-hidden="true"></div><p>로딩 중...</p>`;
    return;
  }

  if (status === "error") {
    statusBox.innerHTML = `
      <p>⚠️ 프로젝트를 불러올 수 없습니다</p>
      <p><small>${escapeHTML(errorMessage)}</small></p>
      <button type="button" class="btn btn-primary" id="retry-btn">다시 시도</button>`;
    $("#retry-btn").addEventListener("click", loadProjects);
    return;
  }

  if (status === "success") {
    if (repos.length === 0) {
      statusBox.innerHTML = `<p>📭 표시할 프로젝트가 없습니다</p>`;
      return;
    }

    // 언어 필터 버튼 (중복 제거)
    const languages = ["All", ...new Set(repos.map(({ language }) => language).filter(Boolean))];
    filtersBox.innerHTML = languages
      .map((lang) => `<button type="button" class="filter-btn${lang === filter ? " active" : ""}" data-lang="${escapeHTML(lang)}" aria-pressed="${lang === filter}">${escapeHTML(lang)}</button>`)
      .join("");

    const visible = filter === "All" ? repos : repos.filter(({ language }) => language === filter);
    grid.innerHTML = visible.map(cardTemplate).join("");
    observeFadeIns();
  }
};

const loadProjects = async () => {
  projectsState.status = "loading"; // 상태 변경 ① 로딩
  renderProjects();                 // 화면 업데이트

  try {
    const url = `https://api.github.com/users/${CONFIG.githubUser}/repos?sort=updated&per_page=100`;
    const response = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });

    if (!response.ok) {
      // 403 = 레이트 리밋(시간당 60회) 초과, 404 = 사용자 없음
      const reason = response.status === 403 ? "GitHub API 요청 한도(시간당 60회)를 초과했습니다. 잠시 후 다시 시도해 주세요." : `서버 응답 오류 (${response.status})`;
      throw new Error(reason);
    }

    const data = await response.json();
    projectsState.repos = data.filter(({ fork }) => !fork); // 포크 저장소 제외
    projectsState.filter = "All";
    projectsState.status = "success";       // 상태 변경 ② 성공
  } catch (error) {
    projectsState.errorMessage = error instanceof TypeError ? "네트워크 연결을 확인해 주세요." : error.message;
    projectsState.status = "error";         // 상태 변경 ③ 실패
  }
  renderProjects();
};

// 이벤트 위임: 필터 버튼은 매번 다시 그려지므로 부모에 한 번만 연결
filtersBox.addEventListener("click", ({ target }) => {
  const btn = target.closest(".filter-btn");
  if (!btn) return;
  projectsState.filter = btn.dataset.lang; // 상태 변경
  renderProjects();                         // 화면 업데이트
});

/* =========================================================
   7) Contact 폼 — 입력 → 유효성 상태 → 에러 메시지
   ========================================================= */
const form = $("#contact-form");
const successMsg = $("#form-success");
const fields = ["name", "email", "message"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const validators = {
  name: (v) => (v.trim() ? "" : "이름을 입력해 주세요.") || (v.trim().length < 2 ? "이름은 2자 이상 입력해 주세요." : ""),
  email: (v) => (!v.trim() ? "이메일을 입력해 주세요." : EMAIL_REGEX.test(v.trim()) ? "" : "올바른 이메일 형식이 아닙니다."),
  message: (v) => (!v.trim() ? "메시지를 입력해 주세요." : v.trim().length < 10 ? "메시지는 10자 이상 입력해 주세요." : ""),
};

const formState = { errors: { name: "", email: "", message: "" } };

const renderField = (id) => {
  const input = $(`#${id}`);
  const error = formState.errors[id];
  $(`#${id}-error`).textContent = error;
  input.classList.toggle("invalid", !!error);
  input.classList.toggle("valid", !error && input.value.trim() !== "");
  input.setAttribute("aria-invalid", String(!!error));
};

const validateField = (id) => {
  formState.errors[id] = validators[id]($(`#${id}`).value); // 상태 변경
  renderField(id);                                          // 화면 업데이트
};

fields.forEach((id) => {
  const input = $(`#${id}`);
  input.addEventListener("input", () => {
    successMsg.textContent = "";
    // 이미 에러가 표시된 필드만 실시간 재검증 (타이핑 중 과한 경고 방지)
    if (formState.errors[id]) validateField(id);
  });
  input.addEventListener("blur", () => validateField(id));
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  fields.forEach(validateField);
  const hasError = fields.some((id) => formState.errors[id]);

  if (hasError) {
    successMsg.textContent = "";
    $(`#${fields.find((id) => formState.errors[id])}`).focus();
    return;
  }

  const { name } = Object.fromEntries(new FormData(form));
  successMsg.textContent = `✅ ${name.trim()}님, 메시지가 접수되었습니다. (데모: 실제 전송은 하지 않습니다)`;
  form.reset();
  fields.forEach((id) => { formState.errors[id] = ""; renderField(id); });
});

/* =========================================================
   8) Hero 타이핑 효과 (보너스)
   ========================================================= */
const typingEl = $("#typing");
const phrases = ["AI 크리에이터입니다", "업무 자동화를 연구합니다", "쉽게 설명하는 사람입니다"];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const runTyping = (phraseIndex = 0, charIndex = 0, deleting = false) => {
  const phrase = phrases[phraseIndex];
  typingEl.textContent = phrase.slice(0, charIndex);

  let delay = deleting ? 40 : 90;
  let nextDeleting = deleting;
  let nextChar = deleting ? charIndex - 1 : charIndex + 1;
  let nextPhrase = phraseIndex;

  if (!deleting && charIndex === phrase.length) { delay = 1600; nextDeleting = true; nextChar = charIndex - 1; }
  else if (deleting && charIndex === 0) { nextDeleting = false; nextChar = 1; nextPhrase = (phraseIndex + 1) % phrases.length; delay = 400; }

  setTimeout(() => runTyping(nextPhrase, nextChar, nextDeleting), delay);
};

if (reduceMotion) typingEl.textContent = phrases[0];
else runTyping();

/* =========================================================
   9) 기타 + 초기화
   ========================================================= */
$("#year").textContent = new Date().getFullYear();
observeFadeIns();
loadProjects();
