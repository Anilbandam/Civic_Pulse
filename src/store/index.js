import { configureStore } from '@reduxjs/toolkit';
import complaints from './complaintsSlice';

export const makeStore = () => configureStore({ reducer: { complaints } });
export const store = makeStore();
