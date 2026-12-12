import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '系統發生未預期的錯誤',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Uncaught application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = '目前連線或資料讀取發生異常，請重新整理頁面後再試一次。';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          if (parsed.error.toLowerCase().includes('permission')) {
            friendly =
              '資料存取權限驗證未通過，請確認是否為授權帳號或重新整理頁面。';
          } else if (parsed.error.toLowerCase().includes('quota')) {
            friendly =
              '系統資料庫今日免費額度已達上限，將於明日（太平洋時間午夜）重設。';
          }
        }
      } catch {
        // non-JSON message
      }

      return (
        <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E6DFD3] rounded-2xl p-6 text-center space-y-4">
            <h2 className="text-lg font-bold text-[#2D2620]">
              系統暫時無法顯示
            </h2>
            <p className="text-sm text-[#5C5147] leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#F4A261] text-[#2D2620] font-semibold text-sm hover:bg-[#EE9247] transition-colors cursor-pointer"
            >
              重新整理頁面
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
