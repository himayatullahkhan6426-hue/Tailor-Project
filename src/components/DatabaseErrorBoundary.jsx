import { Component } from "react";

class DatabaseErrorBoundary extends Component {
  constructor(props) {
    super(props);

    this.state = {
      hasError: false,
    };
  }

  static getDerivedStateFromError() {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Tailor Desk application error:", error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="database-error">
          <h2>Something went wrong</h2>

          <p>
            Tailor Desk encountered an unexpected error.
            Please reload the application.
          </p>

          <button onClick={this.handleReload}>
            Reload Application
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default DatabaseErrorBoundary;