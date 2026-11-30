import React from "react";

interface Props {
    /* What to show instead when the tree throws. */
    fallback: React.ReactNode;
    onTrip?: (error: Error) => void;
    children?: React.ReactNode;
}

interface State {
    tripped: boolean;
}

/*
   The tiles and the sheet each sit behind their own boundary: a throw in
   either takes that piece away and says so in the console, and leaves
   Stash's page (and the card above the tiles) exactly as it was.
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
        try {
            console.warn("[refract-cardpics] card pictures stopped:", error);
        } catch {
            /* no console */
        }
        if (this.props.onTrip) {
            try {
                this.props.onTrip(error);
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
