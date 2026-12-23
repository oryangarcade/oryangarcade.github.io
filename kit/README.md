# 오량 아케이드에 게임 올리기 (친구용)

1. 내 GitHub에 게임을 올리고 GitHub Pages로 배포한다. 주소 예시: `https://내아이디.github.io/게임이름/`
2. 게임 화면 왼쪽 위에 아래 로비 버튼을 붙인다. 누르면 오량 아케이드 메인으로 돌아간다.

```html
<a href="https://oryangarcade.github.io/" title="오량 아케이드" style="position:fixed;top:12px;left:12px;z-index:9999;width:40px;height:40px;border-radius:12px;background:#120a22;display:grid;place-items:center;box-shadow:0 0 0 1px rgba(255,255,255,.15),0 4px 14px rgba(0,0,0,.4)"><img src="https://oryangarcade.github.io/assets/mark.svg" alt="오량 아케이드" width="28" height="28"></a>
```

3. 동희한테 이것만 보내면 메인에 카드가 생긴다.
   - 게임 이름, 한 줄 소개, 태그(예: 액션 · 퍼즐)
   - 게임 주소(https로 시작)
   - 썸네일 이미지 (가로 16:10, 1280x800 권장)
   - 개발자로 표시할 이름(닉네임), 원하면 내 유튜브·깃허브 같은 링크 1개
   - 자세히 보기 창에 넣을 긴 설명, 특징 3~5개 (인원, 로그인 필요 여부 등)

## 로그인 + 클라우드 저장 붙이기

`</body>` 바로 앞에 한 줄만 넣으면 메뉴에 구글 로그인 버튼이 생기고, 기록이 자동으로 클라우드에 저장된다.

```html
<script src="https://oryangarcade.github.io/kit/login.js" data-game="corebreaker"></script>
```

- `data-game`: 코어 브레이커는 `corebreaker`, 점프 타워는 `jumptower`
- 새 게임은 동희한테 게임 이름이랑 localStorage 저장 키를 알려주면 `kit/login.js`에 추가한다.
