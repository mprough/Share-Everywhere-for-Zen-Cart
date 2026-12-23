(() => {
    'use strict';

    // Browser selection offsets use UTF-16 units. The settings limit counts code points.
    const labelSelector = 'input[data-se-characters]';
    document.addEventListener('beforeinput', event => {
        const field = event.target;
        if (event.isComposing || !event.cancelable || !field.matches(labelSelector)) return;
        if (event.inputType !== 'insertText' && event.inputType !== 'insertFromPaste') return;
        if (field.selectionStart === field.selectionEnd &&
            Array.from(field.value).length >= Number(field.dataset.seCharacters)) {
            event.preventDefault();
        }
    });

    // Handle partial pastes, IME commits and browsers without cancelable beforeinput.
    function trimInsertion(event) {
        const field = event.target;
        if (event.isComposing || !field.matches(labelSelector)) return;
        const excess = Array.from(field.value).length - Number(field.dataset.seCharacters);
        if (excess <= 0) return;
        const end = field.selectionStart;
        const insertedTail = Array.from(field.value.slice(0, end)).slice(-excess).join('');
        field.setRangeText('', end - insertedTail.length, end, 'start');
    }
    document.addEventListener('input', trimInsertion);
    document.addEventListener('compositionend', trimInsertion);

    const container = document.getElementById('se-custom-links');
    const template = document.getElementById('se-custom-template');
    const add = document.getElementById('se-add-custom');
    let nextIndex = container.children.length;
    const limit = Number(container.dataset.limit);

    function updateLimit() {
        add.disabled = container.children.length >= limit;
    }

    add.addEventListener('click', () => {
        if (container.children.length >= limit) return;
        const row = template.content.cloneNode(true);
        row.querySelectorAll('[name]').forEach(input => {
            input.name = input.name.replace('__index__', String(nextIndex));
        });
        nextIndex += 1;
        const label = row.querySelector('input[name$="[label]"]');
        container.append(row);
        label.focus();
        updateLimit();
    });

    container.addEventListener('click', event => {
        const remove = event.target.closest('[data-se-remove]');
        if (!remove) return;
        remove.closest('[data-se-custom]').remove();
        updateLimit();
        add.focus();
    });
    updateLimit();
})();
