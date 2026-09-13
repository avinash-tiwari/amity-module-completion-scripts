const questionBlocks = document.querySelectorAll(
    '[data-testid="quiz-question-title"]'
);

let output = '';

questionBlocks.forEach((questionElement, index) => {

    const question = questionElement.innerText.trim();

    // Find the quiz container that contains this question
    const quizCard = questionElement.closest('.quiz-card__main');

    const options = [
        ...quizCard.querySelectorAll(
            '[data-testid="quiz-mc-option-text"]'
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

console.log(output);
