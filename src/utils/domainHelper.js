export const isTrustedDomain = (email) => {
  if (!email) return false;
  return email.toLowerCase().endsWith("@itradiant.com");
};

export const getAutoApprovalDetails = () => ({
  approvalStatus: "Approved",
  approvedBy: null,
  approvalReason: "Trusted company domain",
  approvalSource: "Automatic",
  approvedAt: new Date(),
});
