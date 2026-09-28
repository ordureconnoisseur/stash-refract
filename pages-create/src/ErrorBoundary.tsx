import React from "react";
import { warnOnce } from "./plugin-api";

interface Props {
    /* What to render instead when our own tree throws: Stash's page. */
    fallback: React.ReactNode;
    onTrip?: () => void;
    children?: React.ReactNode;
}

interface State {
    tripped: boolean;
}

/*
   Our own boundary, inside Stash's.

   Stash wraps the whole route in an ErrorBoundary that replaces the page
   with "something went wrong" on any throw. That is a worse outcome than
   the page we are replacing, so anything this bundle renders sits behind
   a boundary of its own that hands the route back to Stash's component
   and drops the body class, letting the theme's DOM restyle resume.
*/
export class RefractErrorBoundary extends React.Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { tripped: false };
    }

    static getDerivedStateFromError(): State {
        return { tripped: true };
    }

    override componentDidCatch(error: Error): void {
        warnOnce("owned create page threw, handing back to Stash's page", error);
        if (this.props.onTrip) {
            try {
                this.props.onTrip();
            } catch {
                /* ignore */
            }
        }
    }

    override render(): React.ReactNode {
        if (this.state.tripped) return this.props.fallback;
        return this.props.children;
    }
}
