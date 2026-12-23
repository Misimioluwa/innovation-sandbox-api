import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode
} from "react";
import { fetchCurrentUser, loginUser, registerUser } from "../api/auth";
import { getStoredToken, setStoredToken } from "../api/client";
import type { LoginInput, PublicUser, RegisterInput } from "../types/api";

interface AuthContextValue {
    user: PublicUser | null;
    token: string | null;
    isBootstrapping: boolean;
    login: (input: LoginInput) => Promise<PublicUser>;
    register: (input: RegisterInput) => Promise<PublicUser>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Holds authentication state for the entire app.
 * On first mount, verifies any persisted JWT via GET /api/auth/me so
 * expired or revoked tokens are cleared automatically.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setToken] = useState<string | null>(() => getStoredToken());
    const [user, setUser] = useState<PublicUser | null>(null);
    const [isBootstrapping, setIsBootstrapping] = useState<boolean>(
        () => getStoredToken() !== null
    );

    useEffect(() => {
        if (!token) {
            setUser(null);
            setIsBootstrapping(false);
            return;
        }

        let cancelled = false;

        fetchCurrentUser(token)
            .then((currentUser) => {
                if (!cancelled) {
                    setUser(currentUser);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setStoredToken(null);
                    setToken(null);
                    setUser(null);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setIsBootstrapping(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [token]);

    const login = useCallback(async (input: LoginInput): Promise<PublicUser> => {
        const result = await loginUser(input);
        setStoredToken(result.accessToken);
        setToken(result.accessToken);
        setUser(result.user);
        return result.user;
    }, []);

    // Automatically log in after registration so the user doesn't have to type credentials twice.
    const register = useCallback(
        async (input: RegisterInput): Promise<PublicUser> => {
            await registerUser(input);
            return login({ email: input.email, password: input.password });
        },
        [login]
    );

    const logout = useCallback(() => {
        setStoredToken(null);
        setToken(null);
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider
            value={{ user, token, isBootstrapping, login, register, logout }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used inside an AuthProvider");
    }
    return context;
}
