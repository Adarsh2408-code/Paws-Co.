using System.Threading.Tasks;
using Panacee.Sigma.Application.Common.Media;

namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IMediaPublisher
{
    Task PublishAsync(object job, string routingKey = MediaQueueConstants.ProcessQueue);
}
