import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';

class RootErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F5EF] p-8 text-center text-[#28231F]">
          <h1 className="font-editorial text-3xl font-semibold text-[#722F43]">
            Diya Boutique Atelier
          </h1>
          <p className="mt-3 max-w-md text-sm text-[#28231F]/80">
            A rendering issue occurred: {this.state.error.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-full bg-[#722F43] px-6 py-2.5 text-xs font-medium tracking-[0.18em] uppercase text-[#F8F5EF]"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </StrictMode>
);
