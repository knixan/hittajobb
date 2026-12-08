/** En ansökan som listan och redigeringsdialogen visar. */
export type JobApplicationItem = {
  id: string;
  fromApp: boolean;
  title: string;
  company: string;
  location: string | null;
  url: string | null;
  status: string | null;
  notes: string | null;
  appliedAt: Date;
};
