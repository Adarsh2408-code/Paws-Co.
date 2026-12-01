using System.Threading.Tasks;

namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IMediaPublisher
{
    Task PublishAsync(object job, string routingKey);
}
