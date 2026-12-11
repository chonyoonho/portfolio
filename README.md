# Yoonho Portfolio

AI 기술·업무 자동화 유튜브 크리에이터 Yoonho의 반응형 포트폴리오 웹사이트입니다.
순수 HTML / CSS / JavaScript만 사용했고, **이벤트 → 상태 변경 → DOM 업데이트** 흐름을 익히는 데 초점을 맞췄습니다.

- 🔗 **배포 URL**: https://chonyoonho.github.io/portfolio/
- 📦 **저장소**: https://github.com/chonyoonho/portfolio

## 스크린샷

| 데스크톱 | 다크 모드 | 모바일 (햄버거 메뉴) |
| --- | --- | --- |
| ![desktop](docs/desktop.png) | ![dark](docs/dark.png) | ![mobile](docs/mobile.png) |

## 사용 기술

- HTML5 (시맨틱 태그: `header` `nav` `main` `section` `article` `footer`)
- CSS3 (변수, Flexbox, Grid, 미디어쿼리, 모바일 퍼스트)
- JavaScript ES6+ (화살표 함수, 구조분해, 템플릿 리터럴, `map`/`filter`/`forEach`, `fetch` + `async/await`)
- Google Fonts (Noto Sans KR) / 외부 라이브러리·프레임워크 없음

## 폴더 구조

```
portfolio/
├── index.html
├── css/style.css
├── js/main.js
├── images/        # 프로필, 파비콘
└── docs/          # README용 스크린샷
```

## 기능 체크리스트

| 기능 | 구현 |
| --- | --- |
| 반응형 (768px / 1024px) | 모바일 퍼스트 미디어쿼리 |
| 햄버거 메뉴 | `classList.toggle('active')` |
| 부드러운 스크롤 | 앵커 클릭 시 `scrollIntoView({behavior:'smooth'})` |
| 다크 모드 | `[data-theme="dark"]` + `localStorage` 저장, 시스템 설정(`prefers-color-scheme`) 감지 |
| GitHub API | 로딩 / 성공 / 에러(재시도 버튼, 403 레이트 리밋 포함) / 빈 상태 |
| 폼 검증 | 필수값, 이메일 형식, 메시지 10자 이상, 필드 아래 에러 표시, 성공 메시지 |
| 보너스 | 언어별 필터(`filter`), 타이핑 효과, 시스템 다크 모드 감지 |

### 기준값 (js/main.js 의 `CONFIG`)

- 네비게이션 배경 변경: **스크롤 60px 이상**
- 맨 위로 버튼 표시: **스크롤 300px 이상**
- 스크롤 애니메이션(Intersection Observer) threshold: **0.2**

## 상태 → 렌더링 흐름

1. **다크 모드**: 토글 클릭 → `themeState.theme` 변경 → `renderTheme()` → `data-theme` 속성/아이콘 갱신
2. **Projects**: `loadProjects()` → `projectsState.status` (loading/success/error) → `renderProjects()`
3. **폼**: `input`/`blur`/`submit` → `formState.errors` 변경 → `renderField()` → 에러 메시지 표시/숨김
4. **필터**: 버튼 클릭 → `projectsState.filter` 변경 → `renderProjects()`

## 로컬 실행

VS Code에서 폴더를 열고 **Live Server**의 "Go Live"를 누르거나:

```bash
python3 -m http.server 8000
```

## 참고

- GitHub API는 인증 없이 **시간당 60회** 제한이 있어, 짧은 시간에 반복 새로고침하면 403 → 에러 UI가 표시됩니다.
- 문의 폼은 데모용으로 실제 이메일을 전송하지 않습니다(Formspree/EmailJS 연동은 추후 과제).
