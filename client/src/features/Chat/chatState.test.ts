import { describe, expect, it } from 'vitest';
import { FALLBACK_MODEL } from '@/core/config/chatConfig';
import { chatReducer, emptyChat } from './chatState';

const model = (id: string) => ({ ...FALLBACK_MODEL, id });

describe('chatReducer', () => {
  it('starts with the default model of the server', () => {
    const state = chatReducer(emptyChat, {
      type: 'SET_MODELS',
      payload: [model('server-default'), model('other')],
    });

    expect(state.selectedModel.id).toBe('server-default');
  });

  it('keeps the model the visitor picked while the server still offers it', () => {
    const picked = chatReducer(emptyChat, { type: 'SET_MODEL', payload: model('other') });

    const state = chatReducer(picked, {
      type: 'SET_MODELS',
      payload: [model('server-default'), model('other')],
    });

    expect(state.selectedModel.id).toBe('other');
  });

  it('keeps the fallback model when the server offers none', () => {
    expect(chatReducer(emptyChat, { type: 'SET_MODELS', payload: [] })).toBe(emptyChat);
  });
});
