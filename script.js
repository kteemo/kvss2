document.addEventListener('DOMContentLoaded', () => {
    // Google Apps Script 웹 앱 URL
    const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwuyiWAIlFPOTIJ_ZMpV84vYP-iZddGlhaoUyHlzRY2IMeJk8YPPbBImsf4F3Qt_B52/exec';

    // DOM 요소
    const screens = document.querySelectorAll('.screen');
    const patientInfoForm = document.getElementById('patient-info-form');
    const startThresholdBtn = document.getElementById('start-threshold-btn');
    const smellYesBtn = document.getElementById('smell-yes-btn');
    const smellNoBtn = document.getElementById('smell-no-btn');
    const startDiscriminationBtn = document.getElementById('start-discrimination-btn');
    const discriminationOptions = document.getElementById('discrimination-options');
    const startIdentificationBtn = document.getElementById('start-identification-btn');
    const restartBtn = document.getElementById('restart-btn');

    // 검사 데이터 및 상태
    let patientInfo = { name: '', recordNumber: '' };
    let scores = { threshold: 0, discrimination: 0, identification: 0 };
    const identificationQuestions = [
        { options: ["오렌지", "검은딸기", "딸기", "파인애플"], answer: "오렌지" }, { options: ["연기", "접착제", "가죽", "풀"], answer: "가죽" }, { options: ["꿀", "초코렛", "계피", "바닐라"], answer: "바닐라" }, { options: ["파", "페퍼민트", "전나무", "양파"], answer: "페퍼민트" }, { options: ["코코낫", "바나나", "호두", "버찌"], answer: "바나나" }, { options: ["복숭아", "사과", "레몬", "자몽"], answer: "레몬" }, { options: ["감초", "버찌", "츄잉껌", "과자"], answer: "감초" }, { options: ["겨자", "고무", "박하뇌", "송진"], answer: "송진" }, { options: ["양파", "찐양배추", "마늘", "당근"], answer: "마늘" }, { options: ["담배", "커피", "포도주", "오렌지"], answer: "커피" }, { options: ["멜론", "복숭아", "후추", "자두"], answer: "복숭아" }, { options: ["간장", "계피", "복숭아", "장미"], answer: "간장" }, { options: ["배", "자두", "나무딸기", "파인애플"], answer: "파인애플" }, { options: ["녹차", "장미", "버찌", "전나무"], answer: "장미" }, { options: ["참기름", "럼주", "꿀", "겨자"], answer: "참기름" }, { options: ["빵", "생선", "치이즈", "햄"], answer: "생선" }
    ];
    let identificationIndex = 0;
    const DISCRIMINATION_TOTAL_QUESTIONS = 16;
    let discriminationIndex = 0;
    let turningPoints = [];
    let currentLevel = 16;
    let lastDirection = 'up';

    // 화면 전환 함수
    const showScreen = (screenId) => {
        screens.forEach(screen => screen.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
    };

    // --- 모든 이벤트 리스너(버튼 클릭 처리)를 설정하는 함수 ---
    function initializeEventListeners() {
        if (patientInfoForm) {
            patientInfoForm.addEventListener('submit', (e) => {
                e.preventDefault();
                patientInfo.name = document.getElementById('patient-name').value;
                patientInfo.recordNumber = document.getElementById('record-number').value;
                if (patientInfo.name && patientInfo.recordNumber) {
                    showScreen('threshold-instruction-screen');
                } else {
                    alert('환자 이름과 병록 번호를 모두 입력해주세요.');
                }
            });
        }
        if (startThresholdBtn) {
            startThresholdBtn.addEventListener('click', startThresholdTest);
        }
        if (startDiscriminationBtn) {
            startDiscriminationBtn.addEventListener('click', startDiscriminationTest);
        }
        if (startIdentificationBtn) {
            startIdentificationBtn.addEventListener('click', startIdentificationTest);
        }
        if (restartBtn) {
            restartBtn.addEventListener('click', () => {
                // 변수 초기화
                patientInfo = { name: '', recordNumber: '' };
                scores = { threshold: 0, discrimination: 0, identification: 0 };
                identificationIndex = 0;
                discriminationIndex = 0;
                turningPoints = [];
                currentLevel = 16;
                lastDirection = 'up';
                patientInfoForm.reset();
                showScreen('patient-info-screen');
            });
        }
        smellYesBtn.addEventListener('click', () => handleThresholdAnswer(true));
        smellNoBtn.addEventListener('click', () => handleThresholdAnswer(false));
        discriminationOptions.addEventListener('click', (e) => {
            if (e.target.tagName !== 'BUTTON') return;
            if (e.target.innerText === '펜 1') {
                scores.discrimination++;
            }
            discriminationIndex++;
            if (discriminationIndex < DISCRIMINATION_TOTAL_QUESTIONS) {
                updateDiscriminationProgress();
            } else {
                showScreen('identification-instruction-screen');
            }
        });
    }

    // --- 검사별 로직 함수들 ---
    function startThresholdTest() {
        showScreen('threshold-test-screen');
        updateThresholdProgress();
    }
    function updateThresholdProgress() {
        document.getElementById('threshold-progress').innerText = `현재 농도 단계: ${currentLevel} / 전환점: ${turningPoints.length} / 7`;
    }
    function handleThresholdAnswer(canSmell) {
        if (canSmell && currentLevel === 16) {
            scores.threshold = 16;
            showScreen('discrimination-instruction-screen');
            return;
        }
        const previousLevel = currentLevel;
        let currentDirection = canSmell ? 'down' : 'up';
        currentLevel = canSmell ? Math.min(16, currentLevel + 1) : Math.max(1, currentLevel - 2);
        if (lastDirection !== currentDirection) {
            turningPoints.push(previousLevel);
        }
        lastDirection = currentDirection;
        updateThresholdProgress();
        if (turningPoints.length >= 7) {
            const lastFourPoints = turningPoints.slice(-4);
            scores.threshold = lastFourPoints.reduce((a, b) => a + b, 0) / lastFourPoints.length;
            showScreen('discrimination-instruction-screen');
        }
    }
    function startDiscriminationTest() {
        discriminationIndex = 0;
        showScreen('discrimination-test-screen');
        updateDiscriminationProgress();
    }
    function updateDiscriminationProgress() {
        document.getElementById('discrimination-progress').innerText = `${discriminationIndex + 1} / ${DISCRIMINATION_TOTAL_QUESTIONS}`;
    }
    function startIdentificationTest() {
        identificationIndex = 0;
        showScreen('identification-test-screen');
        displayIdentificationQuestion();
    }
    function displayIdentificationQuestion() {
        const q = identificationQuestions[identificationIndex];
        document.getElementById('identification-progress').innerText = `${identificationIndex + 1} / ${identificationQuestions.length}`;
        const optionsContainer = document.getElementById('identification-options');
        optionsContainer.innerHTML = '';
        q.options.forEach(option => {
            const button = document.createElement('button');
            button.className = 'option-btn';
            button.innerText = option;
            button.onclick = () => handleIdentificationAnswer(option, q.answer);
            optionsContainer.appendChild(button);
        });
    }
    function handleIdentificationAnswer(selectedOption, correctAnswer) {
        if (selectedOption === correctAnswer) {
            scores.identification++;
        }
        identificationIndex++;
        if (identificationIndex < identificationQuestions.length) {
            displayIdentificationQuestion();
        } else {
            showResults();
        }
    }
    async function showResults() {
        const totalScore = scores.threshold + scores.discrimination + scores.identification;
        document.getElementById('threshold-score').innerText = scores.threshold.toFixed(2);
        document.getElementById('discrimination-score').innerText = scores.discrimination;
        document.getElementById('identification-score').innerText = scores.identification;
        document.getElementById('total-score').innerText = totalScore.toFixed(2);
        const interpretationEl = document.getElementById('score-interpretation');
        if (totalScore >= 30) {
            interpretationEl.innerText = "검사 결과: 정상 후각 (Normosmia)";
        } else if (totalScore >= 15) {
            interpretationEl.innerText = "검사 결과: 후각 감퇴 (Hyposmia)";
        } else {
            interpretationEl.innerText = "검사 결과: 후각 소실 (Anosmia)";
        }
        showScreen('result-screen');
        try {
            await submitToGoogleSheet();
        } catch (error) {
            console.error("데이터 전송 실패:", error);
        }
    }
    async function submitToGoogleSheet() {
        const formData = new FormData();
        formData.append('timestamp', new Date().toLocaleString("ko-KR"));
        formData.append('name', patientInfo.name);
        formData.append('recordNumber', patientInfo.recordNumber);
        formData.append('thresholdScore', scores.threshold.toFixed(2));
        formData.append('discriminationScore', scores.discrimination);
        formData.append('identificationScore', scores.identification);
        formData.append('totalScore', (scores.threshold + scores.discrimination + scores.identification).toFixed(2));
        await fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            body: formData,
        });
    }

    // --- 페이지 로드 시 가장 먼저 실행 ---
    // [수정됨] 이 함수 호출이 빠져서 버튼들이 동작하지 않았습니다.
    initializeEventListeners();
});