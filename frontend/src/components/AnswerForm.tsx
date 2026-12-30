import { useEffect, useRef, useState, type FormEvent } from 'react';

interface Props {
  /** Goes true once the player can type, unless that would open a phone's keyboard. */
  focused: boolean;
  message: string;
  /** A listed spelling the player may have meant. */
  suggestion?: string;
  onAnswer(text: string): void;
}

export function AnswerForm({ focused, message, suggestion, onAnswer }: Props) {
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (focused) input.current?.focus();
  }, [focused]);
  function submit(event: FormEvent) {
    event.preventDefault();
    onAnswer(text);
    setText('');
  }
  return (
    <form onSubmit={submit}>
      <input
        ref={input}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onPaste={(event) => event.preventDefault()}
        maxLength={40}
        placeholder="Type an answer"
        aria-label="Your answer"
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
      />
      <p className="message" role="status">
        {suggestion ? (
          <>
            Did you mean{' '}
            <button
              type="button"
              className="suggestion"
              // Keeps the text box focused, so the phone's keyboard stays open.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onAnswer(suggestion)}
            >
              {suggestion}
            </button>
            ?
          </>
        ) : (
          message
        )}
      </p>
    </form>
  );
}
