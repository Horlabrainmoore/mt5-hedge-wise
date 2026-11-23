import "dotenv/config";

const apiKey = process.env.ALCHEMY_API_KEY;
const ownerAddress = process.argv[2];
const network = "robinhood-mainnet";
const baseUrl = `https://${network}.g.alchemy.com/nft/v3/${apiKey}`;

if (!apiKey) {
  console.error("Missing ALCHEMY_API_KEY. Add it to alchemy-nft-api/.env first.");
  process.exit(1);
}

if (!ownerAddress || !/^0x[a-fA-F0-9]{40}$/.test(ownerAddress)) {
  console.error("Usage: node demo-script.js <0x-wallet-address>");
  process.exit(1);
}

async function getJson(path, params) {
  const url = new URL(`${baseUrl}/${path}`);
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Alchemy NFT API request failed with HTTP ${response.status}.`);
  }

  return response.json();
}

async function main() {
  console.log(`Fetching NFTs for ${ownerAddress} on Robinhood Chain Mainnet...`);

  const collection = await getJson("getNFTsForOwner", {
    owner: ownerAddress,
    pageSize: "5",
  });

  console.log(`Total NFTs reported: ${collection.totalCount ?? "not provided"}`);
  console.log(`Returned in this page: ${collection.ownedNfts?.length ?? 0}`);

  for (const nft of collection.ownedNfts ?? []) {
    console.log(`- ${nft.name || nft.title || "Untitled NFT"}`);
    console.log(`  Contract: ${nft.contract?.address ?? "unknown"}`);
    console.log(`  Token ID: ${nft.tokenId}`);
    console.log(`  Type: ${nft.tokenType ?? "unknown"}`);
  }

  const firstNft = collection.ownedNfts?.[0];
  if (firstNft?.contract?.address && firstNft.tokenId) {
    const metadata = await getJson("getNFTMetadata", {
      contractAddress: firstNft.contract.address,
      tokenId: firstNft.tokenId,
    });

    console.log("\nMetadata for the first NFT:");
    console.log(`Name: ${metadata.name || metadata.title || "Untitled NFT"}`);
    console.log(`Token type: ${metadata.tokenType ?? "unknown"}`);
    console.log(`Token URI: ${metadata.tokenUri ?? "not provided"}`);
    console.log(
      `Image URL: ${metadata.image?.originalUrl || metadata.raw?.metadata?.image || "not provided"}`,
    );
    console.log(`Last updated: ${metadata.timeLastUpdated ?? "not provided"}`);
  }

  if (collection.pageKey) {
    console.log("\nMore results are available; the response includes a pageKey for pagination.");
  }
}

main().catch((error) => {
  console.error(`NFT demo failed: ${error.message}`);
  process.exitCode = 1;
});
