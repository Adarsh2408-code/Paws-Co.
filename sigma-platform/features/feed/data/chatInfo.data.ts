import type { ChatInfoProfile } from "../types/feed.types";

const defaultChatInfo: ChatInfoProfile = {
  chatId: "default",
  name: "Elena Rossi",
  username: "@elena_rossi",
  status: "Active now",
  location: "Milan, IT",
  avatar:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAVoTcGZ3lvXNT_pdE0rBG47CE4nA0ANAXaIewGoEFxi_8C0BDVoY0BMWnD2b93rr4TZus3jbKhuA_Avw8QieWMmILGz4K9tWI-tlvYUCKgfaLK2BpB2jUTBLagpSsE3Y_bskI31gh_NlvoSrKt8I68iYxaixTbmyt9xvu_S60gP_2ON63XBxIYkA1HuyGQRnJVVv49_SmxR03u_hH4KKuni4Gde1DTFRIQjWdChbiTS-xDMGZV9xlkUmMT45SLbBx8hx0UyHDtNap0",
  mediaCountLabel: "128 photos shared",
  linksCountLabel: "15 links",
  actions: [
    { id: "search", label: "Search", icon: "⌕" },
    { id: "voice", label: "Voice", icon: "☎" },
    { id: "video", label: "Video", icon: "◉" },
    { id: "mute", label: "Mute", icon: "🔕" },
  ],
  tabs: [
    { id: "media", label: "Media", active: true },
    { id: "links", label: "Links" },
    { id: "files", label: "Files" },
    { id: "shop", label: "Shop" },
  ],
  media: [
    { id: "m1", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCdpul6EzoCtXLhTO5jS4rtGuS3jXF38pW0_2bpO2qruJqD_E5SGuDs_a8jX-mEaw0ohqf1IkusXqR8JKebI6lGvi1lIn1rv1rQAe1T3UtqJMXpNKjL_qO_-XOmznZYeu0yP7LKt6iPCyc2fqsF-pcA_v5_IHAQPt4hNeUFGUQhnccjvaAhP8UbHQx1PHQUV6817nnQB7GaiPqMASVos3Yse6Huuw5DLgVoS1DU67vTc09gJkJFnQwoTt3mBVK_U7uN_mFf2kQpvWD2" },
    { id: "m2", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBBP_0Z0xE0ET3yxLXSXOWh90nmOXjYjuXgw_kyLembfQhHM03jh8Nvfn9743CWG1SJV8lD3MwJo9o_xHnhhIoJiZ-hJMdthviI0Hu1kmRGfpArDxdLY_BJTyskNdFgYtPKb2ZyqaD9z0H5c2hK2Et3GIkLwBpFdHnUCXPOHiXd2BYMB8Zzhn8p-ynFJUn8HeMzq939QzBGSA3OVBP-F6txViDoJXzzJVCzCg9uHsFRQZcFw663DhgaReUXUUNDOUPlt_AW49886wXn" },
    { id: "m3", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCeOMbWmqCjgbilOYDRJ6RsItuHrgLUIGM6J3d4W-Rm-nm5T2bLgSCaIsM1lia1EMEyoq91hnwkSgVz8Ysxx8wMcGeIZlhszhupE3szmtQlLlaZfPxfkYyrMF7ZjHcSLUfDHfs-0lIMn5C6s5xHunFkYNSpFhQdpsOlkQOiSivAJV7Q9zk1JF14BOSoZY8nMFi9URg5nYqnP-b3TDpquwgahYdqJ-zWMiXVT7OvRBWSQ2WS44pv62el7ozx8rRw28jwLEPgqNN7HavD" },
    { id: "m4", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuA9srxV9R4NULCUA1PKOP8_8YGwj_iyxq50MdQNXKAwSdfVWY-I6PNvwNRNtwfhlRKpO4g7kA1p_zVd2J8QYKaBkWkDVek3PfkxVlKLIvGeZ31ceuRTql1Fg2Y9VYr2TsQaQGK13HuBsGAtTEp8LXV1VswfwUnSNKgYMEq4apvKvi4DxuCCMiDxcitFOWUnPmqAQk4jkXV4xDo9gBWA1kkTSB9mXaxze_NnxkmNCnPNBWBkEof-uPBi0ukg3GfGEOa-j0G5KF-b0HM-" },
    { id: "m5", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDOgondGPX_PEJJzAiXe4iqB0CUx2x2dT2IweJuOjPf_fIoE5o72qntQS71ruP7onuuxSR_1Jwkq-Tb_8IxXH3K-P2FfRXcH33Gp2ILzpaXTN2Wug3MoJRG43nKnU3EoX61vYOAoEmWNL2BOCsUTfReP0y1pKPfulrWj7IEs_Lk5djRMc7_vuuhEPIdPsbW_mu1c2QAbVOYN9d0q5oeaglPK7utkCRrcVDv4t-4cg9FCT9TjFtHEi_C_al5ie0SXjJHt0x24h1rVr0D" },
    { id: "m6", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCw24ZLmUdGk9mvoeY1lsO0_9JXiaGf3XvTZr_xqMoQrg_i5g2EvXpshsBg-mDCjNn1gMtRMig8XFKg6Ll3aEKgDUtrtxBGo6yOEE4Hd6a3mOIzs0oiSur1tzzF-JkKRwAmDSZdJglK5bZEBgh-0DXtPJBuUwG037geT4dINffVc9x9hZvELDMdI_NTm01TWj8cFMxxZqoO35jF2yV1pV_qDZp5Vmw0SlgjSgOGl24JLa_5BNF2xSUBJm9voyCZVe_u_kZ7r2eSNKsX", moreCount: 122 },
  ],
  products: [
    { id: "p1", name: "Vitesse Sport Pro", price: "$180.00", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDHE69-wZ-S9P6uHsr-ahWIU34CZef5IwJQZkiXu_TdjZ4HtZsuPWcgDZRIgWEB5mkyKV8Qd9pXnes_8_v-IRTWLzmzxyyE5iD28EefJRVfHFWydARm7sjonbrlLcFTsmj-krQdQ_qzfeTsWmDvpdjYrsTkb9Uo8yT1_UfGHJB1VV-8PMbXCOj7UC9pRkflKLtMR1yHyE2mP8yvyWU7ZK-CwuDhblvkh7VFT0fGw2VLZUglOpWjUN73H7M8_qA2eTykiLEDMQ8HIkuq" },
    { id: "p2", name: "Sonic-X Wireless", price: "$349.99", image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDTD36Fl__jrOJtYL0hCxZGHMWTtTe979vhuBBZ2Ny6ZBiKqBQpc0YonOELiNFnUxeuRfrIYsgDVtv4-6U-mhbsa0qZeiR4dkGREfhS4RmsLamEVt-j7Gz2uX_eeu-AnVeAZh2Np-gzNFIwopy_vxcGOaB5a5xgbyVLRTagI0cvtPysQFEN_6jDxBxScc19IiLD8fJ80oAu804wnMUzc-w9g3KZlp2rlq_XWznbD0n4RD6WVSWb_z_ZpO4tCGuCqk-XaD_m-7bPzFjO" },
  ],
  links: [{ id: "l1", title: "Design Trends 2024: The Return of Brutalism", meta: "medium.com • 4 min read" }],
  options: [
    { id: "o1", label: "Search in Conversation", icon: "⌕" },
    { id: "o2", label: "Notification Settings", icon: "🔔" },
    { id: "o3", label: "Privacy & Safety", icon: "🛡" },
  ],
  danger: [
    { id: "d1", label: "Block Elena Rossi", icon: "⛔" },
    { id: "d2", label: "Clear Chat History", icon: "🗑" },
  ],
};

export const chatInfoById: Record<string, ChatInfoProfile> = {
  default: defaultChatInfo,
};
