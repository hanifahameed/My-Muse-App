import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Something unexpected happened.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Muse ErrorBoundary caught:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FDF8FC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#EDDCFE] rounded-2xl p-8 text-center">
            <h1 className="text-2xl font-bold text-[#2B193D] mb-2">Assalam o Alaikum</h1>
            <p className="text-sm text-[#6C537E] mb-6 leading-relaxed">
              Muse ran into a small hiccup while loading this page. Please refresh and try again.
            </p>
            <button
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#DB2777] text-white text-sm font-semibold hover:bg-[#BE185D] transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Muse
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
