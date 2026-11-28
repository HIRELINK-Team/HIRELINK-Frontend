# 유학생 API 연동 점검

점검 기준: 2026-11-26 조회한 `https://api.hirelink.site/v3/api-docs`와 로컬 `feature/80-student-api-integration`. 아래의 연결 상태는 정적 코드 기준이며 실제 서버 성공을 뜻하지 않는다. 사업주 전용 API와 탈퇴는 구현 범위에서 제외한다.

2026-11-28 재조회한 OpenAPI JSON은 11월 26일 원본과 전체 내용이 동일하다. 기존 미연동 사유 및 백엔드 확인 사항은 그대로 유효하며, 이번 점검 범위에서 로그아웃은 제외한다. 정적 명세 비교는 실제 서버 동작 검증을 대신하지 않는다.

## 인증 및 가입

유학생 소셜 인증의 확정된 프론트 콜백은 `https://hirelink.site/auth/social/callback`이다. 동일 탭에서 시작한 인증만 결과를 교환하며, 콜백에서 CSRF 조회 후 일회성 결과를 요청한다. 오류 쿼리와 직접 접근은 로그인 화면으로 이동한다. Vercel의 기존 SPA rewrite가 직접 접근을 `index.html`로 전달한다. 운영 서버 설정 및 실제 OAuth·쿠키 왕복 검증 필요.

2026-11-28 운영 점검: `GET /api/auth/social/kakao?role=STUDENT`와 `GET /api/auth/social/google?role=STUDENT`가 각각 503 `SOCIAL_LOGIN_UNAVAILABLE`을 반환한다. 소셜 인증 설정 확인이 서버에서 필요하며 실제 콜백·쿠키 교환은 이 상태에서 검증할 수 없다. 이메일 로그인은 Swagger상 서버 `LOCAL_LOGIN_ENABLED` 또는 `QA_LOGIN_ALLOWED_EMAILS` 설정에 의해 제한된다. 운영에서 실제 설정값과 QA 계정 허용 여부를 백엔드에서 확인해야 한다. OAuth 콜백이 API 도메인에서 설정한 host-only 쿠키를 프론트 도메인의 `/api` 프록시에서 읽을 수 있는지 배포 환경에서 검증이 필요하다.

| API | 화면/코드 | 현황 |
| --- | --- | --- |
| GET `/api/auth/social/{provider}` | 진입·로그인, `src/api/socialAuth.ts` | 브라우저 이동, role=STUDENT 연결. 리다이렉트·쿠키 실검증 필요 |
| POST `/api/auth/social/result` | `StudentSocialAuthCallback` | CSRF 및 쿠키 사용, LOGIN/SIGNUP_REQUIRED 분기. 기존 계정 결과는 일회성 |
| GET/PUT `/api/auth/social/terms` | `StudentTermsAgreementRoute` | 호출 연결. 표시 본문 버전과 서버 `currentVersion` 비교가 없어 실제 본문 버전 확인 필요 |
| POST `/api/auth/social/registration/front`, `/back`, `/stay-document` | `StudentSocialRegistrationPage` | 파일 업로드 연결. 실제 OCR·만료 분기 검증 필요 |
| POST `/api/auth/social/phone-verifications`, `/verify` | 온보딩 전화번호 인증 | 연결. 실제 SMS·가입 완료 후 상태 검증 필요 |
| PUT `/api/auth/social/birth-date` | 가입 | 종료된 API. 연결 불필요 |
| POST `/api/auth/login`, `/signup`, `/refresh`, `/logout`; GET `/api/auth/csrf` | 로그인·세션 | 이메일 로그인 분기 연결. 로그아웃 API 함수는 있으나 화면 호출이 없어 미연결. 실제 쿠키·만료·갱신 검증 필요 |
| POST `/api/auth/phone-verifications`, `/verify` | 온보딩·프로필 전화 인증 | 호출 연결. 실제 인증 검증 필요 |
| GET `/api/users/me/onboarding`; POST `/api/students/me/onboarding` | 온보딩 분기·완료 | 연결. 실제 모드에서 좌표가 없거나 범위를 벗어나면 제출을 차단하고 안내. 현재 입력은 좌표를 확보하지 못하므로 좌표 획득 방식 확정 전 실제 완료 불가 |

## 프로필·조건·추천

| API | 화면/코드 | 현황 |
| --- | --- | --- |
| GET/POST/PATCH `/api/students/me/profile` | 내 정보·온보딩 | 조회 및 PATCH 연결. POST 함수 존재; 실제 응답과 오류 처리 검증 필요 |
| POST `/api/students/me/careers`, PATCH/DELETE `/api/students/me/careers/{careerId}` | 경력 | Swagger상 개별 쓰기 종료. 프로필 PATCH 사용, 개별 함수는 사용 여부 확인 후 정리 대상 |
| GET/PATCH `/api/students/me/matching-preferences` | 희망 업종·시간·위치·우선순위 | 기존 좌표를 유지해 반경 저장, 좌표 부재 및 서버 실패 시 오류 표시. 변경된 주소의 좌표 획득 방식은 미확정. 야간 격자에서 다음 날 오전 6~9시 선택과 서버 시간 왕복을 지원. 실제 저장 검증 필요 |
| GET/POST `/api/recommendations`; POST `/api/recommendations/refresh`; GET `/api/recommendations/{id}` | 매칭 목록·상세 | 신규 계정의 추천 배치 404는 홈에서 빈 추천으로 처리하고 추천 생성 실패를 안내. 목록은 `RecommendationListItem`을 참조. 네 가지 지원 상태와 생략된 상태를 처리하며 실제 응답 검증 필요 |
| GET `/api/job-postings/{jobPostingId}` | 추천 공고 상세 | 호출 연결. 실제 데이터 검증 필요 |
| GET `/api/students/me/working-conditions` | 나의 근무 가능 조건 | 근무시간 계산 결과와 오류 표시 연결. 실제 활성 배지 계정 검증 필요; 지원 가능 업종은 API가 제공하지 않아 기존 예시 유지 |

## 지원 및 채용 공통 흐름

| API | 화면/코드 | 현황 |
| --- | --- | --- |
| POST `/api/applications`; GET `/api/applications/me`, `/api/applications/{id}`; PATCH `/api/applications/{applicationId}/withdraw` | 추천·지원 현황·상세 | 호출 연결. 목록의 종료 상태와 nullable 응답 기한, 종료 사유별 화면 상태 및 홈 집계 보완. 실제 응답 및 상태 전이 확인 필요 |
| PATCH `/api/offers/{offerId}/accept`, `/reject` | 채용 제안 | 호출 연결. 실제 계정에서 확인 필요 |
| GET `/api/matches/me`, `/api/matches/{id}` | 채용 완료 | 호출 연결. 실제 계정에서 확인 필요 |
| GET `/api/notifications/popups`; PATCH `/api/notifications/popups/{notificationId}/confirm` | 채용 팝업 | 미연동. 팝업 표시 시점·중복 확인 UX 확인 필요 |

## 서류 및 마이페이지

| API | 화면/코드 | 현황 |
| --- | --- | --- |
| GET `/api/students/me/documents/enrollment`; POST `/api/students/me/documents/enrollment/preview`, `/{draftId}/confirm` | 재학증명서 | 조회·업로드·확정 연결. 실제 파일 및 오류 검증 필요 |
| GET `/api/students/me/documents/{kind}`; POST `/api/students/me/documents/{kind}/preview`, `/{draftId}/confirm` | 성적·TOPIK | 성공 응답 스키마 미명시로 OCR·확정 미연동. 실제 모드에서 모의 등록 차단; 데모는 기존 mock 유지 |
| GET `/api/students/me/documents/completion`, `/api/students/me/badge` | 서류 목록·배지 | 실제 모드 서류 목록의 항목별 상태·완성률 연결. 재학서류 확정 후 두 상태 재조회, 배지 비활성→활성일 때만 발급 화면 표시. 실제 계정 검증 필요 |
| GET `/api/students/me/registration`; POST `/api/students/me/registration-renewals/front`, `/{renewalId}/back`, `/{renewalId}/stay-document`, `/{renewalId}/confirm`; POST `/api/students/me/stay-expiration-notice/claim` | 외국인등록증 갱신·만료 안내 | 미연동. 실제 모드의 모의 등록 차단; 갱신과 가입용 인증은 별도 계약, 화면 단계 및 오류 UX 확인 필요 |
| GET/PUT `/api/users/me/term-agreements`; GET `/api/users/me/term-agreements/location` | 약관·위치 동의 | 이메일 가입 화면은 GET 메타데이터의 ID를 약관별로 매핑하고 표시 본문에 대해 검증된 버전과 `currentVersion`이 일치할 때만 PUT한다. 현재 본문 버전이 미확인이라 저장은 차단된다. 위치 약관 연결은 별도 확인 필요 |
| POST `/api/developer-inquiries` | 고객센터 | 문의 진입 항목은 있으나 입력·제출 화면 부재. 임의 구현 보류 |

## #80 머지 전 확인

- 백엔드 협의에 따라 일반·소셜 가입 약관의 표시 본문 버전은 `v1`이며 서버 버전과 다르면 저장을 차단한다. 일반 약관 목록의 실제 항목 검증은 필요하다.
- 재배포된 Swagger는 추천 목록에 `RecommendationListItem`을 사용하고 `applicationId`, `applicationStatus`를 선택적 nullable 필드로 정의한다. 상태는 `WAITING_RESPONSE`, `OFFERED`, `COMPLETED`, `ENDED`이다.

- 희망 근무지: 주소 검색·지오코딩 제공자, 사용 가능한 키와 좌표 획득 정책을 확인해야 한다. 좌표가 없으면 온보딩 제출이 차단된다.
- 약관: 화면에 표시하는 각 본문과 서버 약관 ID 및 버전의 대응, 위치 동의 버전 및 동의 상태가 없는 신규 계정의 응답을 확인해야 한다. 본문과 일치가 검증되지 않은 버전을 임의로 전송하지 않는다.
- 일반 GET에서 가입 화면에 필요한 다섯 약관이 제공되는지 실서버 확인이 필요하다.
- 추천: 목록 응답 스키마와 `applicationId`, `applicationStatus` 제공 여부, 신규 계정 배치 생성의 실제 응답을 확인해야 한다.
- 추천 최초 생성이 409이면 기존 배치가 생성된 경우를 위해 목록 조회를 한 번 재시도하며, 재조회도 실패하면 기존 생성 오류를 안내한다.
- 온보딩의 현재 위치 버튼은 데모 모드에서만 예시 주소를 사용한다. 실제 모드에서는 좌표 제공 방식과 동의 계약이 확정될 때까지 고정 주소를 사용하지 않는다.
- 로그아웃: API 함수는 있으나 연결된 화면이 없어 보류한다. 노출 위치와 동작을 결정해야 한다.
- 실제 서버에서 신규 가입 → 약관 → 좌표 입력 → 온보딩 → 홈·추천 및 로그아웃, 06:00~09:00 포함 근무시간 저장·재조회와 오류 경로를 검증해야 한다.

## 확인 사항

- Swagger에 주소 검색·지오코딩 endpoint가 없다. 좌표 획득 수단과 운영 정책을 확인한다.
- 추천 목록의 선택적 `applicationId`, `applicationStatus` 실제 응답과 종료 후 재지원 정책을 확인한다.
- 약관별 프론트 본문과 서버 버전의 정확한 대응을 확인한다. 서버 버전을 그대로 전송하는 것은 본문 일치 검증이 아니다.
- 테스트 계정으로 소셜 신규·기존 로그인, 쿠키·CSRF, 약관 저장, 전화 인증, 온보딩, 프로필, 조건, 추천, 서류의 성공·실패 경로를 확인한다.
- 데모 모드의 `studentDataSource`는 mock을 사용한다. 실연동 검증은 데모 모드를 꺼서 수행한다.
- 미연동 범위는 API 함수 존재와 실제 화면 연결을 구분한 정적 점검이다. 현재 화면과 명세만으로 UX·정책이 결정되지 않은 항목은 임의 연결하지 않는다.

## 카카오 Local API 도입 계획

2026-11-28: 주소 검색은 카카오 지도 Web SDK의 `services.Geocoder.addressSearch`를 사용한다. 온보딩 및 프로필에서 검색 결과를 선택하면 주소와 좌표를 함께 보관하며 입력을 변경하면 좌표를 지운다. `.env.local`에 `VITE_KAKAO_JAVASCRIPT_KEY`를 설정하고 카카오맵 사용 설정을 켠 뒤 JavaScript 키의 SDK 도메인에 개발 및 운영 도메인을 등록해야 한다. 이 키는 공개 클라이언트 키이며 REST API 키나 Admin 키는 사용하지 않는다. 키와 등록된 도메인으로 실제 검색을 검증해야 한다. GPS는 위치 동의 저장 계약 확인 후 연결한다.

- 주소 검색은 `GET https://dapi.kakao.com/v2/local/search/address.json`의 `query`를 사용하고 결과 선택 시 `x`를 경도, `y`를 위도로 변환한다. 장소명 검색이 필요하면 keyword 검색을 별도로 사용한다. GPS는 동의와 브라우저 권한 획득 후 역지오코딩이 필요하다.
- REST API 키는 서버 측 환경변수 예: `KAKAO_REST_API_KEY`에만 저장하고 서버 프록시에서 `Authorization: KakaoAK ...`로 호출한다. `VITE_` 변수는 브라우저에 공개되므로 REST 키를 넣지 않는다. 배포 환경의 키 관리, 카카오 앱 플랫폼 등록 및 허용 IP 설정, 쿼터와 호출 제한을 확인한다.
- REST 프록시는 현 Web SDK 방식에 필요하지 않다. JavaScript 키 발급 및 도메인 등록, GPS 위치 동의 버전 및 저장 정책은 확인 필요하다. 출처: https://apis.map.kakao.com/web/documentation/, https://developers.kakao.com/docs/en/getting-started/security-guideline
