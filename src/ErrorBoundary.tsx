import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './components';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Unhandled application error', error, errorInfo);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className='grid min-h-dvh place-items-center bg-background px-4'>
          <section
            role='alert'
            aria-labelledby='error-title'
            className='w-full max-w-md rounded-card border border-border bg-surface p-6 text-center shadow-card'
          >
            <h1 id='error-title' className='font-display text-2xl font-bold text-foreground'>
              Algo salió mal
            </h1>
            <p className='mt-2 text-sm text-muted'>
              Ocurrió un error inesperado al mostrar la aplicación.
            </p>
            <div className='mt-6 flex flex-wrap justify-center gap-3'>
              <Button onClick={this.handleRetry}>Reintentar</Button>
              <Button variant='secondary' onClick={() => window.location.reload()}>
                Recargar página
              </Button>
            </div>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
