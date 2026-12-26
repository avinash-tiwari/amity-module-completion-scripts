(async () => {

    // ============================================
    // CONFIG
    // ============================================

    const API_KEY_STORAGE_KEY = 'openaiApiKey';
    let OPENAI_API_KEY = localStorage.getItem(API_KEY_STORAGE_KEY);
    if (!OPENAI_API_KEY) {
        OPENAI_API_KEY = window.prompt('Enter your OpenAI API key:')?.trim();
        if (!OPENAI_API_KEY) {
            console.warn('OpenAI API key was not provided; skipping GPT call.');
            return;
        }
        localStorage.setItem(API_KEY_STORAGE_KEY, OPENAI_API_KEY);
    }
    const MODEL = 'gpt-5.6-luna';


    // ============================================
    // EXTRACT QUESTIONS
    // ============================================

    const questionBlocks = document.querySelectorAll(
        '.quiz-card__main'
    );

    let output = '';

    questionBlocks.forEach((questionElement, index) => {

        const question = questionElement.innerText.trim();

        // Find the quiz container that contains this question
        const quizCard = questionElement.closest('.quiz-card__main');

        const options = [
            ...questionElement.querySelectorAll(
                '[data-testid="quiz-card-option"], [data-test-id="quiz-card-option"]'
            )
        ].map(option => option.innerText.trim());

        output += `QUESTION ${index + 1}\n`;
        output += `${question}\n\n`;

        options.forEach((option, i) => {
            output += `${String.fromCharCode(65 + i)}. ${option}\n`;
        });

        output += '\n';

    });



    copy(output);


    // ============================================
    // SEND TO GPT
    // ============================================

    const prompt = `
Answer the following multiple-choice questions.

Rules:
- Give exactly one option for each question.
- Return ONLY the option letter and answer text.
- Do not explain anything.
- Keep the answers in the same order as the questions.

${output}
`;
    if (!questionBlocks.length) {
        console.warn('skipping GPT call as no questions has been extracted!');
        return;
    }
    try {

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
        // PARSE GPT RESPONSE
        // ========================================

        const data = await response.json();



        const answer = data.output
            ?.flatMap(item => item.content || [])
            ?.filter(content => content.type === 'output_text')
            ?.map(content => content.text)
            ?.join('\n')
            ?.trim();


        if (!answer) {
            console.error('Could not extract GPT response:', data);
            throw new Error('No output text found in GPT response');
        }


        // ========================================
        // DISPLAY ANSWERS
        // ========================================

        console.log('====================================');
        console.log('GPT ANSWERS');
        console.log('====================================');

        console.log(answer);

    } catch (error) {

        console.error(
            'Failed to get answers from GPT:',
            error
        );

    }

})();
