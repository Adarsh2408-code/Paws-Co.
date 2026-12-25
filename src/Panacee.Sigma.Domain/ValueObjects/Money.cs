using System.Globalization;

namespace Panacee.Sigma.Domain.ValueObjects;

/// <summary>
/// Money value object representing an amount in integer paise (1/100 of a rupee).
/// All money in the marketplace is stored and computed as integer paise to avoid
/// floating-point rounding errors.
/// </summary>
public readonly record struct Money(long AmountPaise, string Currency = "INR")
{
    public static Money Zero => new(0, "INR");

    public static Money FromRupees(decimal rupees)
    {
        if (rupees < 0) throw new ArgumentOutOfRangeException(nameof(rupees), "Money cannot be negative.");
        var paise = (long)Math.Round(rupees * 100m, MidpointRounding.AwayFromZero);
        return new Money(paise, "INR");
    }

    public static Money FromPaise(long paise)
    {
        if (paise < 0) throw new ArgumentOutOfRangeException(nameof(paise), "Money cannot be negative.");
        return new Money(paise, "INR");
    }

    public Money Add(Money other)
    {
        if (Currency != other.Currency) throw new InvalidOperationException("Cannot add money with different currencies.");
        return new Money(checked(AmountPaise + other.AmountPaise), Currency);
    }

    public Money Subtract(Money other)
    {
        if (Currency != other.Currency) throw new InvalidOperationException("Cannot subtract money with different currencies.");
        var result = checked(AmountPaise - other.AmountPaise);
        if (result < 0) throw new InvalidOperationException("Money subtraction would result in a negative amount.");
        return new Money(result, Currency);
    }

    /// <summary>
    /// Calculates a percentage of this amount using basis points (1 bp = 0.01%).
    /// Result is rounded half-up to the nearest paise.
    /// </summary>
    public Money Percentage(int basisPoints)
    {
        if (basisPoints < 0 || basisPoints > 10000)
            throw new ArgumentOutOfRangeException(nameof(basisPoints), "Basis points must be between 0 and 10000.");
        var amount = (long)Math.Round((decimal)AmountPaise * basisPoints / 10000m, MidpointRounding.AwayFromZero);
        return new Money(amount, Currency);
    }

    public override string ToString()
    {
        var rupees = AmountPaise / 100m;
        return rupees.ToString("F2", CultureInfo.InvariantCulture) + " " + Currency;
    }

    public string ToDisplayString()
    {
        var rupees = AmountPaise / 100m;
        return "₹" + rupees.ToString("N2", CultureInfo.InvariantCulture);
    }
}
