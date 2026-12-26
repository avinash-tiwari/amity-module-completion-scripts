
(async () => {

    const PRICING = {
        input: 0.10,
        cachedInput: 0.01,
        output: 0.50
    };

    // ============================================
    // CONFIG
    // ============================================

    const API_KEY_STORAGE_KEY = 'openaiApiKey';
    let OPENAI_API_KEY = localStorage.getItem(API_KEY_STORAGE_KEY);
    if (!OPENAI_API_KEY) {
        OPENAI_API_KEY = window.prompt('Enter your OpenAI API key:')?.trim();
        if (!OPENAI_API_KEY) {
            console.warn('OpenAI API key was not provided; stopping module completion.');
            return;
        }
        localStorage.setItem(API_KEY_STORAGE_KEY, OPENAI_API_KEY);
    }
    const MODEL = 'gpt-5.6-luna';

    const wait = ms =>
        new Promise(resolve => setTimeout(resolve, ms));


    // ============================================
    // 1. SCROLL TO BOTTOM
    // ============================================

    console.log('Scrolling to bottom...');

    window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: 'instant'
    });

    await wait(1500);


    // ============================================
    // 2. CLICKABLE ELEMENTS
    // ============================================

    const clickableSelectors = [
        '.blocks-accordion__toggler',
        '.blocks-tabs__header-item',
        '.block-process-card__start-btn',
        '.carousel-controls-item-btn',
        '.flashcard-side-flip__btn',
        '.labeled-graphic-marker',
        '.labeled-graphic-marker__pin'
    ];

    clickableSelectors.forEach(selector => {

        document.querySelectorAll(selector).forEach(element => {
            element.click();
        });

    });

    await wait(500);


    // ============================================
    // 3. EXTRACT QUESTIONS
    // ============================================

    const questionBlocks = document.querySelectorAll(
        '[data-testid="block-kc-card"], [data-test-id="block-kc-card"]'
    );

    const questions = [];

    questionBlocks.forEach((block, index) => {

        const question = block
            .querySelector('.quiz-card__title')
            ?.innerText.trim();

        const options = [
            ...block.querySelectorAll(
                '[data-testid="quiz-mc-option-text"], [data-test-id="quiz-mc-option-text"]'
            )
        ].map(option => option.innerText.trim());

        if (!question) return;

        questions.push({
            number: index + 1,
            block,
            question,
            options
        });

    });

    if (!questions.length) {
        console.warn('No questions fetched!');
        return;
    }


    // ============================================
    // 4. PREPARE GPT PROMPT
    // ============================================

    const questionStatement = questions.map(q => `
QUESTION ${q.number}
${q.question}

${q.options
            .map((option, i) =>
                `${String.fromCharCode(65 + i)}. ${option}`
            )
            .join('\n')}
`).join('\n');

    const prompt = `
Answer the following multiple-choice questions.

Rules:
- Give exactly one option for each question.
- Return ONLY the answers.
- Do not explain anything.
- Use the option letter and answer text.
- Keep the same question order.

Use this format:
1: A
2: B
3: C

Questions:

${questionStatement}
`;


    // ============================================
    // 5. CALL OPENAI
    // ============================================

    try {

        console.log('Sending questions to GPT...');

        const response = await fetch(
            'https://api.openai.com/v1/responses',
            {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${OPENAI_API_KEY}`
                },

                body: JSON.stringify({
                    model: MODEL,
                    input: prompt
                })
            }
        );


        // ========================================
        // HANDLE API ERROR
        // ========================================

        if (!response.ok) {

            const errorText = await response.text();

            throw new Error(
                `OpenAI API Error ${response.status}: ${errorText}`
            );

        }


        // ========================================
        // PARSE RESPONSE
        // ========================================

        const data = await response.json();

        const answer =
            data.output
                ?.map(item =>
                    item.content
                        ?.filter(content =>
                            content.type === 'output_text' &&
                            content.text?.trim()
                        )
                        .map(content => content.text)
                        .join('\n')
                )
                .filter(Boolean)
                .join('\n\n') || '';

        if (!answer) {
            throw new Error('API response did not contain any output text.');
        }


        // ========================================
        // 6. API COST CALCULATION
        // ========================================

        const usage = data.usage || {};

        const inputTokens = usage.input_tokens || 0;
        const outputTokens = usage.output_tokens || 0;
        const totalTokens = usage.total_tokens || 0;

        const cachedTokens =
            usage.input_tokens_details?.cached_tokens || 0;

        const regularInputTokens = Math.max(
            0,
            inputTokens - cachedTokens
        );

        const inputCost =
            (regularInputTokens * PRICING.input) / 1_000_000;

        const cachedInputCost =
            (cachedTokens * PRICING.cachedInput) / 1_000_000;

        const outputCost =
            (outputTokens * PRICING.output) / 1_000_000;

        const totalCost =
            inputCost + cachedInputCost + outputCost;

        console.log(
            'TOTAL API COST: $' + totalCost.toFixed(8)
        );


        // ========================================
        // 7. DISPLAY GPT ANSWERS
        // ========================================

        console.log('====================================');
        console.log('GPT ANSWERS');
        console.log('====================================');

        console.log(answer);


        // ============================================
        // 8. PARSE GPT ANSWERS
        // ============================================

        const answerMap = new Map();

        answer.split('\n').forEach(line => {

            const match = line.match(
                /^\s*(\d+)\s*[:.)-]\s*([A-Z])\b/i
            );

            if (match) {

                answerMap.set(
                    Number(match[1]),
                    match[2].toUpperCase()
                );

            }

        });


        // ============================================
        // 9. SELECT AND SUBMIT ANSWERS
        // ============================================

        console.log('Starting quiz submissions...');

        const results = [];

        for (const q of questions) {

            const selectedLetter = answerMap.get(q.number);

            if (!selectedLetter) {

                console.warn(
                    `No GPT answer found for question ${q.number}`
                );

                continue;

            }

            const optionIndex =
                selectedLetter.charCodeAt(0) - 65;

            const radioInputs = [
                ...q.block.querySelectorAll(
                    'input.quiz-multiple-choice-option__input[type="radio"]'
                )
            ];

            const selectedInput = radioInputs[optionIndex];

            if (!selectedInput) {

                console.warn(
                    `Option ${selectedLetter} not found for question ${q.number}`
                );

                continue;

            }


            // Select answer
            selectedInput.click();

            await wait(250);


            // Find submit button inside current question block
            const submitButton = q.block.querySelector(
                'button[data-testid="quiz-submit-button"], button[data-testid="quiz-submit-button"], .quiz-card__submit .quiz-card__button'
            );

            if (!submitButton || submitButton.disabled) {

                console.warn(
                    `Submit button unavailable for question ${q.number}`
                );

                continue;

            }


            // Submit answer
            submitButton.click();

            console.log(
                `Question ${q.number}: Selected ${selectedLetter} and submitted.`
            );

            results.push({
                question: q.number,
                selectedAnswer: selectedLetter,
                submitted: true
            });

            await wait(600);

        }

        // ============================================
        // 10. CONTINUING THE MODULE
        // ============================================


        // ============================================
        // 10. CLICK CONTINUE BUTTON
        // ============================================

        console.log('Waiting for Continue button...');

        const continueTimeout = 15000;
        const startTime = Date.now();

        let continueButton = null;

        while (Date.now() - startTime < continueTimeout) {

            continueButton = document.querySelector(
                'button[data-testid="continue-btn"]'
            );

            if (
                continueButton &&
                continueButton.getClientRects().length > 0 &&
                !continueButton.disabled
            ) {
                break;
            }

            await wait(500);
        }

        if (
            continueButton &&
            continueButton.getClientRects().length > 0 &&
            !continueButton.disabled
        ) {

            continueButton.click();

            console.log('Continue button clicked successfully.');

        } else {

            console.warn('Continue button did not become visible or enabled.');

        }


        // ============================================
        // 10. FINAL SUMMARY
        // ============================================

        console.log('====================================');
        console.log('QUIZ SUBMISSION SUMMARY');
        console.log('====================================');

        console.table(results);

        console.log(
            `Submitted ${results.length} / ${questions.length} questions.`
        );

        console.log('Total tokens:', totalTokens);


    } catch (error) {

        console.error('Failed to process quiz:', error);

    }

})();
