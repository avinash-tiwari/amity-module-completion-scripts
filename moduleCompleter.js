(() => {

    // ============================================
    // CLICKABLE ELEMENTS
    // Add more selectors to this array later
    // ============================================

    const clickableSelectors = [
        '.blocks-accordion__toggler',
        '.blocks-tabs__header-item',
        '.block-process-card__start-btn',
        '.carousel-controls-item-btn',
        '.flashcard-side-flip__btn',
        '.labeled-graphic-marker'
    ];

    clickableSelectors.forEach(selector => {

        const elements = document.querySelectorAll(selector);

        console.log(`Found ${elements.length} elements for: ${selector}`);

        elements.forEach(element => {
            element.click();
        });

    });


    // ============================================
    // EXTRACT QUESTIONS
    // ============================================

    const questionBlocks = document.querySelectorAll(
        '[data-testid="block-kc-card"]'
    );

    let output =
        'Answer the following Questions\n' +
        'Give one option only. Also just give me answers and no explainations.\n';


    questionBlocks.forEach((block, index) => {

        const question = block
            .querySelector('.quiz-card__title')
            ?.innerText
            .trim();

        const options = [
            ...block.querySelectorAll(
                '[data-testid="quiz-mc-option-text"]'
            )
        ].map(option => option.innerText.trim());


        output += `QUESTION ${index + 1}\n`;
        output += `${question}\n\n`;


        options.forEach((option, i) => {
            output += `${String.fromCharCode(65 + i)}. ${option}\n`;
        });

    });


    // ============================================
    // COPY TO CLIPBOARD
    // ============================================

    copy(output);

})();
