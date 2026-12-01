namespace Projects
{
    // Placeholder metadata implementation for Aspire's AddProject<TProject> generic overload.
    // The real Aspire SDK expects TProject to implement Aspire.Hosting.IProjectMetadata.
    // Provide a minimal implementation to satisfy the generic constraint at compile time.
    public class Web : global::Aspire.Hosting.IProjectMetadata
    {
        public string Name => "web";
        public string ProjectPath => "..\\Panacee.Sigma.Web\\Panacee.Sigma.Web.csproj";
    }
}
