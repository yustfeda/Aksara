import React from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Error caught cleanly to prevent blank-screen crashes on mobile/desktop.
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetCache = () => {
    try {
      localStorage.removeItem('aksara_rtdb_versions_v1');
      if (typeof indexedDB !== 'undefined') {
        indexedDB.deleteDatabase('aksara_osis_cache_v1');
      }
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f4f7fc] flex items-center justify-center p-6">
          <div className="w-full max-w-sm bg-white rounded-[28px] p-7 shadow-xl border border-slate-100 text-center flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">Tampilan Perlu Dimuat Ulang</h1>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Terjadi kendala sementara pada perangkat. Tekan tombol di bawah untuk memuat ulang aplikasi dengan aman.
              </p>
            </div>
            <div className="w-full flex flex-col gap-2">
              <button
                onClick={this.handleReload}
                className="w-full h-11 rounded-2xl bg-[#1847c6] hover:bg-[#1e40af] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Muat Ulang</span>
              </button>
              <button
                onClick={this.handleResetCache}
                className="w-full h-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
              >
                Bersihkan Cache Lokal &amp; Muat Ulang
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
