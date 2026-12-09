ALTER TABLE `paper_openalex` ADD `topics` text DEFAULT '[]' NOT NULL;
--> statement-breakpoint
INSERT INTO `paper_openalex` (`paper_id`, `next_check_at`, `topics`)
SELECT paper_id, 0, json_group_array(json_object('id', topic_id, 'name', name, 'score', score))
FROM (
  SELECT pt.paper_id, pt.topic_id, t.name, pt.score
  FROM paper_topics pt
  JOIN topics t ON t.id = pt.topic_id
  ORDER BY pt.paper_id, pt.score DESC, pt.topic_id
)
GROUP BY paper_id
ON CONFLICT (`paper_id`) DO UPDATE SET `topics` = excluded.`topics`;
--> statement-breakpoint
DROP TABLE `paper_topics`;
--> statement-breakpoint
-- A development database may contain the mapping from the earlier PR migration.
DROP TABLE IF EXISTS `interest_openalex_topics`;
--> statement-breakpoint
DROP TABLE `topics`;
--> statement-breakpoint
-- OpenAlex Topics (CC0). Each description excerpt is attributed by Topic ID.
-- https://github.com/ourresearch/openalex-topic-classification/blob/98df3b96c36128819075dd86949c9f18411fab40/v2/data/topics/topics.json
UPDATE `interests`
SET `description` = `description` || CASE `key`
  -- T10719
  WHEN '3d-vision' THEN char(10) || '3D Shape Modeling and Analysis: This cluster of papers focuses on the analysis, reconstruction, and representation of three-dimensional shapes using deep learning techniques, point clouds, and'
  -- T13806
  WHEN 'applied-mathematics' THEN char(10) || 'Mathematical and Computational Methods: This cluster of papers covers a wide range of topics related to mathematical modeling, including interpolation, partial fractions, differential equations, numer'
  -- T10818
  WHEN 'astrophysics' THEN char(10) || 'Astrophysics and Cosmic Phenomena: This cluster of papers focuses on high-energy astrophysics and particle acceleration studies, including research on cosmic rays, neutrinos, blazars, supernova r'
  -- T10323, T11522
  WHEN 'circuits-electronics' THEN char(10) || 'Analog and Mixed-Signal Circuit Design: This cluster of papers focuses on the design and implementation of analog circuits, particularly in CMOS technology, for biomedical applications. The topics cov' || char(10) || 'VLSI and FPGA Design Techniques: This cluster of papers focuses on the design, optimization, and challenges of field-programmable gate arrays (FPGAs) and application-specific integrated circuit'
  -- T13816
  WHEN 'communications-signal-processing' THEN char(10) || 'Advanced Signal Processing Techniques: This cluster of papers encompasses a wide range of topics in the field of telecommunication engineering and network management. It includes research on digital '
  -- T11682
  WHEN 'condensed-matter' THEN char(10) || 'Advanced Condensed Matter Physics: This cluster of papers explores the properties and behavior of quantum spin liquids in frustrated magnets, with a focus on topics such as spin-orbit coupling, K'
  -- T10317
  WHEN 'databases' THEN char(10) || 'Advanced Database Systems and Queries: This cluster of papers focuses on data stream management systems and techniques, including continuous queries, XML and relational database systems, query optimi'
  -- T12993
  WHEN 'developmental-psychology' THEN char(10) || 'Psychology of Development and Education: This cluster of papers explores various aspects of psychology in education, focusing on topics such as the Zone of Proximal Development, inclusive education, cu'
  -- T10715, T10772
  WHEN 'distributed-systems' THEN char(10) || 'Distributed and Parallel Computing Systems: This cluster of papers focuses on distributed grid computing systems, encompassing topics such as resource management, task scheduling, workflow management, com' || char(10) || 'Distributed systems and fault tolerance: This cluster of papers focuses on research related to fault tolerance, consistency, and resilience in distributed systems. It covers topics such as Byzantine fa'
  -- T13565
  WHEN 'education-learning' THEN char(10) || 'Education and Learning Interventions: This cluster of papers explores various aspects of smart learning, including online education, e-learning, self-efficacy, virtual reality, and lifelong learning'
  -- T10015
  WHEN 'genomics' THEN char(10) || 'Genomics and Phylogenetic Studies: This cluster of papers focuses on the statistical analysis, alignment, and annotation of RNA sequencing data, including methods for transcript quantification, p'
  -- T10775
  WHEN 'image-generation' THEN char(10) || 'Generative Adversarial Networks and Image Synthesis: This cluster of papers focuses on the application of Generative Adversarial Networks (GANs) in image processing, including image synthesis, style transfer, repr'
  -- T12026
  WHEN 'interpretability' THEN char(10) || 'Explainable Artificial Intelligence (XAI): This cluster of papers focuses on Explainable Artificial Intelligence (XAI) and the development of interpretable models, visual explanations, and responsible ma'
  -- T13589
  WHEN 'literature-cultural-studies' THEN char(10) || 'Literary and Cultural Studies: This cluster of papers covers a wide range of topics related to discourse analysis, communication, rhetoric, and social change. It includes studies on cultural '
  -- T10181
  WHEN 'machine-translation' THEN char(10) || 'Natural Language Processing Techniques: This cluster of papers focuses on statistical machine translation, neural machine translation, dependency parsing, word sense disambiguation, and part-of-speech'
  -- T10047, T11742
  WHEN 'macroeconomics-finance' THEN char(10) || 'Financial Markets and Investment Strategies: This cluster of papers explores asset pricing models, stock returns, market efficiency, investor sentiment, liquidity risk, behavioral finance, momentum investi' || char(10) || 'Economic Theory and Policy: This cluster of papers explores the causes and macroeconomic implications of various trends, including income distribution, financial crises, aggregate demand, '
  -- T13151
  WHEN 'management-innovation' THEN char(10) || 'Business Strategies and Innovation: This cluster of papers covers a wide range of topics related to strategic management and innovation in business, including the application of frameworks like Bl'
  -- T10522, T14510
  WHEN 'medical-imaging' THEN char(10) || 'Medical Imaging Techniques and Applications: This cluster of papers focuses on the use of Positron Emission Tomography (PET) imaging in oncology, covering topics such as PET/CT imaging, cancer tumor imagin' || char(10) || 'Medical Imaging and Analysis: This cluster of papers focuses on the automated segmentation, detection, and identification of vertebrae in medical imaging data, particularly CT and MRI scans '
  -- T10581
  WHEN 'neuroscience' THEN char(10) || 'Neural dynamics and brain function: This cluster of papers explores the dynamics of neuronal oscillations, synchronization, and neural activity in cortical networks. It investigates the role of ga'
  -- T10848
  WHEN 'optimization' THEN char(10) || 'Advanced Multi-Objective Optimization Algorithms: This cluster of papers focuses on the application of evolutionary algorithms, surrogate modeling, and optimization techniques to solve multiobjective optimizati'
  -- T13859
  WHEN 'organic-synthesis' THEN char(10) || 'Organic Chemistry Synthesis Methods: This cluster of papers focuses on recent developments in organic synthesis, particularly in the areas of cyclization reactions, enol ethers, furanones, butenoli'
  -- T11185
  WHEN 'power-energy-systems' THEN char(10) || 'Integrated Energy Systems Optimization: This cluster of papers focuses on the integration of renewable energy systems, including wind, water, and solar power, into existing power grids. It covers topi'
  -- T13500
  WHEN 'probability-statistics' THEN char(10) || 'Probability and Statistical Research: This cluster of papers covers a wide range of topics related to probability theory, statistical modeling, and data analysis. It includes discussions on survival'
  -- T12041
  WHEN 'public-health' THEN char(10) || 'Public Health Policies and Education: This cluster of papers covers a wide range of topics related to public health, health promotion, ethics, and the performance of health systems. It discusses the'
  -- T10020, T10622
  WHEN 'quantum-physics' THEN char(10) || 'Quantum Information and Cryptography: This cluster of papers covers a wide range of topics in the field of quantum information, including quantum entanglement, cryptography, computation, metrology, ' || char(10) || 'Quantum Mechanics and Applications: This cluster of papers explores the foundational aspects of quantum mechanics, including decoherence, Bell inequalities, quantum measurement, interpretations of'
  -- T10462
  WHEN 'reinforcement-learning' THEN char(10) || 'Reinforcement Learning in Robotics: This cluster of papers encompasses a wide range of advancements in reinforcement learning algorithms and their applications, including deep learning, neural net'
  -- T11307
  WHEN 'representation-learning' THEN char(10) || 'Domain Adaptation and Few-Shot Learning: This cluster of papers focuses on the advances in transfer learning and domain adaptation, including topics such as few-shot learning, unsupervised learning, re'
  -- T10462, T10653
  WHEN 'robot-learning' THEN char(10) || 'Reinforcement Learning in Robotics: This cluster of papers encompasses a wide range of advancements in reinforcement learning algorithms and their applications, including deep learning, neural net' || char(10) || 'Robot Manipulation and Learning: This cluster of papers focuses on robotic grasping, learning from demonstration, deep learning for object pose estimation, human-robot collaboration, and sensor'
  -- T10653
  WHEN 'robot-manipulation' THEN char(10) || 'Robot Manipulation and Learning: This cluster of papers focuses on robotic grasping, learning from demonstration, deep learning for object pose estimation, human-robot collaboration, and sensor'
  -- T10586
  WHEN 'robot-navigation' THEN char(10) || 'Robotic Path Planning Algorithms: This cluster of papers focuses on sampling-based algorithms, optimal motion planning, and path planning for robot navigation. It covers topics such as collision'
  -- T11045
  WHEN 'security-privacy' THEN char(10) || 'Privacy, Security, and Data Protection: This cluster of papers explores the multifaceted aspects of internet users'' information privacy concerns, including the impact of online social networks, person'
  -- T10314
  WHEN 'social-psychology' THEN char(10) || 'Social and Intergroup Psychology: This cluster of papers explores intergroup relations, social identity theories, implicit biases, stereotype threat, prejudice reduction, power dynamics, system '
  -- T11714
  WHEN 'vision-language' THEN char(10) || 'Multimodal Machine Learning Applications: This cluster of papers focuses on the development and improvement of visual question answering systems, image captioning techniques, and neural networks for und'
  ELSE ''
END
WHERE `key` IN ('3d-vision', 'applied-mathematics', 'astrophysics', 'circuits-electronics', 'communications-signal-processing', 'condensed-matter', 'databases', 'developmental-psychology', 'distributed-systems', 'education-learning', 'genomics', 'image-generation', 'interpretability', 'literature-cultural-studies', 'machine-translation', 'macroeconomics-finance', 'management-innovation', 'medical-imaging', 'neuroscience', 'optimization', 'organic-synthesis', 'power-energy-systems', 'probability-statistics', 'public-health', 'quantum-physics', 'reinforcement-learning', 'representation-learning', 'robot-learning', 'robot-manipulation', 'robot-navigation', 'security-privacy', 'social-psychology', 'vision-language');
