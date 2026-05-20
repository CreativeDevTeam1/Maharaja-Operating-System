export type SessionUser = {
  id: string;
  name: string;
  role: string;
};

export type Session = {
  user: SessionUser;
  expiresAt: string;
};
