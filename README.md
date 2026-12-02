# 모기게임
## [게임하러가기](https://mosquito-phi.vercel.app/)

![메인 이미지](./assets/image.png)

날아다니는 모기를 눌러 숫자를 모으고, 합계 10을 만들어 점수를 올리는 캐주얼 숫자 게임입니다. 60초 동안 최대한 많은 모기 조합을 완성해 보세요.

## 게임 방법

1. **게임 시작**을 누릅니다.
2. 모기에 적힌 숫자를 눌러 선택합니다.
3. 선택한 숫자의 합이 10이 되면 점수를 얻습니다.
4. 합계가 10을 넘으면 선택이 초기화됩니다. 실행 취소와 다시 선택 버튼으로 조합을 조정할 수 있습니다.
5. 60초가 끝나기 전에 가능한 많은 조합을 완성하세요. 최고 점수는 브라우저에 저장됩니다.

## 실행하기

### 준비물

- Node.js 18 이상
- npm

### 개발 서버

```bash
git clone <저장소 URL>
cd mosquito
npm install
npm run dev
```

터미널에 표시된 로컬 주소를 브라우저에서 엽니다. 기본 개발 주소는 `http://localhost:5173`입니다.

### 프로덕션 빌드

```bash
npm run build
npm run preview
```

빌드 결과는 `dist/`에 생성됩니다. `npm run preview`로 배포 전 빌드를 로컬에서 확인할 수 있습니다.

## 배포하기

Vercel에서 저장소를 가져오면 Vite 프로젝트로 배포할 수 있습니다. 설정은 저장소의 `vercel.json`을 따르며, 빌드 명령은 `npm run build`, 출력 디렉터리는 `dist`입니다.

## 기술 스택

- JavaScript
- Vite 6
- HTML / CSS

## 라이선스

이 프로젝트는 [MIT 라이선스](./LICENSE)로 공개되어 있습니다.
