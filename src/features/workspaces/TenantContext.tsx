import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/features/auth/AuthContext";
import type { Business, Workspace } from "@/types/database";

interface TenantContextValue {
  workspaces: Workspace[];
  businesses: Business[];
  activeWorkspace: Workspace | null;
  activeBusiness: Business | null;
  loading: boolean;
  refresh: () => Promise<void>;
  setActiveWorkspace: (workspaceId: string) => void;
  setActiveBusiness: (businessId: string) => void;
  createWorkspace: (name: string) => Promise<Workspace>;
  createBusiness: (values: {
    legal_name: string;
    display_name: string;
    registration_number?: string;
    tax_identification_number?: string;
    address?: string;
    contact_email?: string;
    contact_phone?: string;
    country?: string;
    currency?: string;
  }) => Promise<Business>;
}

const TenantContext = createContext<TenantContextValue | undefined>(undefined);

export function TenantProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(
    localStorage.getItem("link.activeWorkspace"),
  );
  const [activeBusinessId, setActiveBusinessId] = useState<string | null>(
    localStorage.getItem("link.activeBusiness"),
  );
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    if (!user) {
      setWorkspaces([]);
      setBusinesses([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data: workspaceData, error: workspaceError } = await supabase
      .from("workspaces")
      .select("*")
      .order("created_at", { ascending: false });
    if (workspaceError) throw workspaceError;

    const nextWorkspaces = (workspaceData ?? []) as Workspace[];
    setWorkspaces(nextWorkspaces);

    let workspaceId = activeWorkspaceId;
    if (
      !workspaceId ||
      !nextWorkspaces.some((workspace) => workspace.id === workspaceId)
    ) {
      workspaceId = nextWorkspaces[0]?.id ?? null;
      setActiveWorkspaceId(workspaceId);
      if (workspaceId)
        localStorage.setItem("link.activeWorkspace", workspaceId);
      else localStorage.removeItem("link.activeWorkspace");
    }

    if (workspaceId) {
      const { data: businessData, error: businessError } = await supabase
        .from("businesses")
        .select("*")
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: false });
      if (businessError) throw businessError;
      const nextBusinesses = (businessData ?? []) as Business[];
      setBusinesses(nextBusinesses);
      let businessId = activeBusinessId;
      if (
        !businessId ||
        !nextBusinesses.some((business) => business.id === businessId)
      ) {
        businessId = nextBusinesses[0]?.id ?? null;
        setActiveBusinessId(businessId);
        if (businessId) localStorage.setItem("link.activeBusiness", businessId);
        else localStorage.removeItem("link.activeBusiness");
      }
    } else {
      setBusinesses([]);
      setActiveBusinessId(null);
      localStorage.removeItem("link.activeBusiness");
    }
    setLoading(false);
  };

  useEffect(() => {
    void refresh().catch(() => setLoading(false));
  }, [user?.id]);

  useEffect(() => {
    if (activeWorkspaceId) void refresh().catch(() => setLoading(false));
  }, [activeWorkspaceId]);

  const setActiveWorkspace = (workspaceId: string) => {
    setActiveWorkspaceId(workspaceId);
    setActiveBusinessId(null);
    localStorage.setItem("link.activeWorkspace", workspaceId);
    localStorage.removeItem("link.activeBusiness");
  };

  const setActiveBusiness = (businessId: string) => {
    setActiveBusinessId(businessId);
    localStorage.setItem("link.activeBusiness", businessId);
  };

  const createWorkspace = async (name: string) => {
    if (!user) throw new Error("Authentication required");
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const { data, error } = await supabase
      .rpc("create_workspace", { p_name: name.trim(), p_slug: slug || null })
      .single();
    if (error) throw error;

    const workspace = data as Workspace;

    setActiveWorkspace(workspace.id);
    await refresh();
    return workspace;
  };

  const createBusiness = async (values: {
    legal_name: string;
    display_name: string;
    registration_number?: string;
    tax_identification_number?: string;
    address?: string;
    contact_email?: string;
    contact_phone?: string;
    country?: string;
    currency?: string;
  }) => {
    if (!activeWorkspaceId)
      throw new Error("Select or create a workspace first");
    const { data, error } = await supabase
      .rpc("create_business", {
        p_workspace_id: activeWorkspaceId,
        p_legal_name: values.legal_name,
        p_display_name: values.display_name,
        p_registration_number: values.registration_number || null,
        p_tax_identification_number: values.tax_identification_number || null,
        p_address: values.address || null,
        p_contact_email: values.contact_email || null,
        p_contact_phone: values.contact_phone || null,
        p_country: values.country || "Nigeria",
        p_currency: values.currency || "NGN",
      })
      .single();
    if (error) throw error;

    const business = data as Business;

    await refresh();
    setActiveBusiness(business.id);
    return business;
  };

  const activeWorkspace =
    workspaces.find((workspace) => workspace.id === activeWorkspaceId) ?? null;
  const activeBusiness =
    businesses.find((business) => business.id === activeBusinessId) ?? null;

  return (
    <TenantContext.Provider
      value={{
        workspaces,
        businesses,
        activeWorkspace,
        activeBusiness,
        loading,
        refresh,
        setActiveWorkspace,
        setActiveBusiness,
        createWorkspace,
        createBusiness,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const context = useContext(TenantContext);
  if (!context) throw new Error("useTenant must be used within TenantProvider");
  return context;
}
