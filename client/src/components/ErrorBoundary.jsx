import React, { Component } from "react";
import FallbackError from "./FallbackError";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log the error details
    console.error("ErrorBoundary caught an unhandled runtime error:", error, errorInfo);
    
    this.setState({
      errorInfo: errorInfo
    });

    // Integration point for Sentry or other error reporting platforms
    this.logErrorToService(error, errorInfo);
  }

  logErrorToService(error, errorInfo) {
    try {
      // Optional Sentry or Rollbar reporting
      if (window.Sentry && typeof window.Sentry.captureException === "function") {
        window.Sentry.captureException(error, { extra: errorInfo });
      }
      
      // If a custom reporting service is passed as a prop, trigger it
      if (this.props.onReportError && typeof this.props.onReportError === "function") {
        this.props.onReportError(error, errorInfo);
      }
    } catch (loggingError) {
      console.error("Failed to report error to third-party tracking service:", loggingError);
    }
  }

  resetErrorBoundary = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      const { fallback, fallbackRender } = this.props;

      // 1. Support custom element/fallback prop
      if (fallback) {
        return fallback;
      }

      // 2. Support render-prop fallbackRender
      if (fallbackRender && typeof fallbackRender === "function") {
        return fallbackRender({
          error: this.state.error,
          errorInfo: this.state.errorInfo,
          resetErrorBoundary: this.resetErrorBoundary,
        });
      }

      // 3. Fallback to default custom FallbackError component
      return (
        <FallbackError
          error={this.state.error}
          errorInfo={this.state.errorInfo}
          resetErrorBoundary={this.resetErrorBoundary}
        />
      );
    }

    return this.props.children;
  }
}
