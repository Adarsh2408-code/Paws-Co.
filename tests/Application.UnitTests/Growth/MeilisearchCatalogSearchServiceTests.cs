using System.Text.Json;
using NUnit.Framework;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using Panacee.Sigma.Infrastructure.Services.Search;
using Shouldly;

namespace Panacee.Sigma.Application.UnitTests.Growth;

public class MeilisearchCatalogSearchServiceTests
{
    [Test]
    public void ShouldSerializeFiltersAndSortMode()
    {
        var query = new CatalogSearchQuery(
            Keyword: "grain free",
            Species: PetSpecies.Dog,
            CategoryId: 4,
            MinPricePaise: 50000,
            MaxPricePaise: 250000,
            MinRating: 4.0m,
            InStockOnly: true,
            Sort: "price_asc",
            Page: 2,
            PageSize: 10);

        var json = JsonSerializer.Serialize(MeilisearchCatalogSearchService.BuildSearchPayload(query));
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;

        root.GetProperty("q").GetString().ShouldBe("grain free");
        root.GetProperty("offset").GetInt32().ShouldBe(10);
        root.GetProperty("limit").GetInt32().ShouldBe(10);
        root.GetProperty("sort")[0].GetString().ShouldBe("minPricePaise:asc");

        var filters = root.GetProperty("filter").EnumerateArray().Select(e => e.GetString()).ToList();
        filters.ShouldContain("status = \"Active\"");
        filters.ShouldContain("species = \"Dog\"");
        filters.ShouldContain("categoryId = 4");
        filters.ShouldContain("minPricePaise >= 50000");
        filters.ShouldContain("minPricePaise <= 250000");
        filters.ShouldContain("inStock = true");
    }
}
