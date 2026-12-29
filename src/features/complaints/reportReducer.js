export const emptyReport = {
  category: '', title: '', description: '', priority: 'medium', image: null,
  latitude: '', longitude: '', address: '', extra: '',
};
export const initialForm = { step: 0, data: emptyReport, past: [], future: [] };

// useReducer with immutable updates and undo / redo history
export function reportReducer(state, action) {
  switch (action.type) {
    case 'change': {
      const data = { ...state.data, ...action.values };
      return { ...state, data, past: [...state.past, state.data].slice(-30), future: [] };
    }
    case 'undo':
      if (!state.past.length) return state;
      return { ...state, data: state.past.at(-1), past: state.past.slice(0, -1), future: [state.data, ...state.future] };
    case 'redo':
      if (!state.future.length) return state;
      return { ...state, data: state.future[0], past: [...state.past, state.data], future: state.future.slice(1) };
    case 'step':
      return { ...state, step: Math.min(3, Math.max(0, action.step)) };
    case 'reset':
      return initialForm;
    default:
      return state;
  }
}
