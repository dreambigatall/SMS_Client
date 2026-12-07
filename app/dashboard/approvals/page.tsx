"use client";

import { Avatar, Badge, Button, Empty, PageHeader, Pager, Panel, Skeleton, toast } from "@/components/ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { usePatchUser } from "@/store/serverstate/server/users/mutation";
import {
  userKeys,
  usersPendingQueryOptions,
} from "@/store/serverstate/server/users/queries";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { UserOutlined } from "@ant-design/icons";
import { useMemo, useState } from "react";

type PendingUser = {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileType?: string;
};

function profileLabel(type: string) {
  const lower = type.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export default function DashboardApprovalsPage() {
  const qc = useQueryClient();
  const patchUser = usePatchUser();
  const [page, setPage] = useState(1);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const pageSize = 10;

  const pendingQuery = useQuery({
    ...usersPendingQueryOptions({ page, limit: pageSize }),
  });

  const rows = useMemo(
    () => (pendingQuery.data?.data ?? []) as PendingUser[],
    [pendingQuery.data?.data],
  );

  return (
    <div>
      <PageHeader
        icon={<UserOutlined />}
        title="Pending approvals"
        description="People who signed up with an invite code. Approve them so they can sign in."
      />

      <Panel title="Waiting for approval" flush>
        {pendingQuery.isPending ? (
          <div className="px-5 pb-5" aria-busy="true">
            <Skeleton active avatar paragraph={{ rows: 1 }} />
            <Skeleton active avatar paragraph={{ rows: 1 }} />
          </div>
        ) : rows.length === 0 ? (
          <div className="pb-6">
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No one is waiting for approval." />
          </div>
        ) : (
          <ul className="ui-person-list">
            {rows.map((u) => {
              const name = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || (u.email ?? "New user");
              return (
                <li key={u.id} className="ui-person-row">
                  <Avatar name={name} />
                  <div className="ui-person">
                    <p className="ui-person-name">{name}</p>
                    <p className="ui-person-meta">
                      {u.email}
                      {u.profileType ? <Badge tone="info">{profileLabel(u.profileType)}</Badge> : null}
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={approvingId !== null}
                    aria-label={`Approve ${name}`}
                    onClick={async () => {
                      setApprovingId(u.id);
                      try {
                        await patchUser.mutateAsync({
                          userId: u.id,
                          body: { status: "ACTIVE" },
                        });
                        toast.success(`${name} can now sign in.`);
                        void qc.invalidateQueries({ queryKey: userKeys.all });
                      } catch (e) {
                        toast.error(getApiErrorMessage(e, "Could not approve this user."));
                      } finally {
                        setApprovingId(null);
                      }
                    }}
                  >
                    {approvingId === u.id ? "Approving…" : "Approve"}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <Pager
        label="Pending users pages"
        noun="pending users"
        page={page}
        pageSize={pageSize}
        total={pendingQuery.data?.meta?.total ?? 0}
        onPageChange={setPage}
      />
    </div>
  );
}
